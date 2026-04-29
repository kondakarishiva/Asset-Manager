import { Router, type IRouter, type Request, type Response } from "express";
import { and, asc, eq, inArray } from "drizzle-orm";
import {
  db,
  cartItemsTable,
  productsTable,
  productImagesTable,
} from "@workspace/db";
import {
  GetCartResponse,
  AddCartItemBody,
  UpdateCartItemBody,
  UpdateCartItemParams,
  RemoveCartItemParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/adminMiddleware";

const router: IRouter = Router();

async function buildCart(userId: string) {
  const rows = await db
    .select({
      id: cartItemsTable.id,
      productId: cartItemsTable.productId,
      quantity: cartItemsTable.quantity,
      productTitle: productsTable.title,
      price: productsTable.price,
      stock: productsTable.stock,
      createdAt: cartItemsTable.createdAt,
    })
    .from(cartItemsTable)
    .innerJoin(productsTable, eq(cartItemsTable.productId, productsTable.id))
    .where(eq(cartItemsTable.userId, userId))
    .orderBy(asc(cartItemsTable.createdAt));

  const productIds = rows.map((r) => r.productId);
  const imgMap = new Map<string, string>();
  if (productIds.length) {
    const imgs = await db
      .select({
        productId: productImagesTable.productId,
        url: productImagesTable.url,
        sortOrder: productImagesTable.sortOrder,
      })
      .from(productImagesTable)
      .where(inArray(productImagesTable.productId, productIds))
      .orderBy(asc(productImagesTable.sortOrder));
    for (const i of imgs) if (!imgMap.has(i.productId)) imgMap.set(i.productId, i.url);
  }

  const items = rows.map((r) => ({
    id: r.id,
    productId: r.productId,
    productTitle: r.productTitle,
    productImageUrl: imgMap.get(r.productId) ?? "",
    price: Number(r.price),
    quantity: r.quantity,
    stock: r.stock,
  }));

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const itemCount = items.reduce((s, i) => s + i.quantity, 0);
  return { items, subtotal, itemCount };
}

router.get("/cart", requireAuth, async (req: Request, res: Response): Promise<void> => {
  const cart = await buildCart(req.user!.id);
  res.json(GetCartResponse.parse(cart));
});

router.delete("/cart", requireAuth, async (req: Request, res: Response): Promise<void> => {
  await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, req.user!.id));
  const cart = await buildCart(req.user!.id);
  res.json(GetCartResponse.parse(cart));
});

router.post(
  "/cart/items",
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const parsed = AddCartItemBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const { productId, quantity } = parsed.data;

    const [product] = await db
      .select({ id: productsTable.id, stock: productsTable.stock })
      .from(productsTable)
      .where(eq(productsTable.id, productId));
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const qty = quantity ?? 1;

    const [existing] = await db
      .select()
      .from(cartItemsTable)
      .where(
        and(
          eq(cartItemsTable.userId, req.user!.id),
          eq(cartItemsTable.productId, productId),
        ),
      );

    if (existing) {
      const newQty = Math.min(existing.quantity + qty, product.stock);
      await db
        .update(cartItemsTable)
        .set({ quantity: newQty })
        .where(eq(cartItemsTable.id, existing.id));
    } else {
      await db.insert(cartItemsTable).values({
        userId: req.user!.id,
        productId,
        quantity: Math.min(qty, product.stock),
      });
    }

    const cart = await buildCart(req.user!.id);
    res.json(GetCartResponse.parse(cart));
  },
);

router.patch(
  "/cart/items/:itemId",
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const params = UpdateCartItemParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const body = UpdateCartItemBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: body.error.message });
      return;
    }

    const [item] = await db
      .select()
      .from(cartItemsTable)
      .where(
        and(
          eq(cartItemsTable.id, params.data.itemId),
          eq(cartItemsTable.userId, req.user!.id),
        ),
      );
    if (!item) {
      res.status(404).json({ error: "Item not found" });
      return;
    }

    await db
      .update(cartItemsTable)
      .set({ quantity: body.data.quantity })
      .where(eq(cartItemsTable.id, item.id));

    const cart = await buildCart(req.user!.id);
    res.json(GetCartResponse.parse(cart));
  },
);

router.delete(
  "/cart/items/:itemId",
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const params = RemoveCartItemParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    await db
      .delete(cartItemsTable)
      .where(
        and(
          eq(cartItemsTable.id, params.data.itemId),
          eq(cartItemsTable.userId, req.user!.id),
        ),
      );
    const cart = await buildCart(req.user!.id);
    res.json(GetCartResponse.parse(cart));
  },
);

export default router;
