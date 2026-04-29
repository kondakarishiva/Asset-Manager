import { Router, type IRouter, type Request, type Response } from "express";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import {
  db,
  cartItemsTable,
  ordersTable,
  orderItemsTable,
  productsTable,
  productImagesTable,
} from "@workspace/db";
import {
  GetMyOrderParams,
  GetMyOrderResponse,
  ListMyOrdersResponse,
  PlaceOrderBody,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/adminMiddleware";

const router: IRouter = Router();

async function loadOrders(orders: { id: string }[]) {
  if (orders.length === 0) return new Map<string, any[]>();
  const items = await db
    .select()
    .from(orderItemsTable)
    .where(inArray(orderItemsTable.orderId, orders.map((o) => o.id)))
    .orderBy(asc(orderItemsTable.id));
  const map = new Map<string, any[]>();
  for (const i of items) {
    const arr = map.get(i.orderId) ?? [];
    arr.push({
      id: i.id,
      productId: i.productId,
      productTitle: i.productTitle,
      productImageUrl: i.productImageUrl,
      price: Number(i.price),
      quantity: i.quantity,
    });
    map.set(i.orderId, arr);
  }
  return map;
}

function serializeOrder(order: typeof ordersTable.$inferSelect, items: any[]) {
  return {
    id: order.id,
    status: order.status as
      | "pending"
      | "confirmed"
      | "shipped"
      | "delivered"
      | "cancelled",
    totalAmount: Number(order.totalAmount),
    shippingName: order.shippingName,
    shippingAddress: order.shippingAddress,
    shippingCity: order.shippingCity,
    shippingPostalCode: order.shippingPostalCode,
    shippingPhone: order.shippingPhone,
    items,
    createdAt: order.createdAt,
  };
}

router.get(
  "/orders",
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const orders = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.userId, req.user!.id))
      .orderBy(desc(ordersTable.createdAt));
    const itemsMap = await loadOrders(orders);
    res.json(
      ListMyOrdersResponse.parse(
        orders.map((o) => serializeOrder(o, itemsMap.get(o.id) ?? [])),
      ),
    );
  },
);

router.get(
  "/orders/:id",
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const params = GetMyOrderParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const [order] = await db
      .select()
      .from(ordersTable)
      .where(
        and(
          eq(ordersTable.id, params.data.id),
          eq(ordersTable.userId, req.user!.id),
        ),
      );
    if (!order) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    const itemsMap = await loadOrders([order]);
    res.json(GetMyOrderResponse.parse(serializeOrder(order, itemsMap.get(order.id) ?? [])));
  },
);

router.post(
  "/orders",
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const body = PlaceOrderBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: body.error.message });
      return;
    }

    const cartRows = await db
      .select({
        id: cartItemsTable.id,
        productId: cartItemsTable.productId,
        quantity: cartItemsTable.quantity,
        productTitle: productsTable.title,
        price: productsTable.price,
        stock: productsTable.stock,
      })
      .from(cartItemsTable)
      .innerJoin(productsTable, eq(cartItemsTable.productId, productsTable.id))
      .where(eq(cartItemsTable.userId, req.user!.id));

    if (cartRows.length === 0) {
      res.status(400).json({ error: "Cart is empty" });
      return;
    }

    const productIds = cartRows.map((r) => r.productId);
    const imgs = await db
      .select({
        productId: productImagesTable.productId,
        url: productImagesTable.url,
        sortOrder: productImagesTable.sortOrder,
      })
      .from(productImagesTable)
      .where(inArray(productImagesTable.productId, productIds))
      .orderBy(asc(productImagesTable.sortOrder));
    const imgMap = new Map<string, string>();
    for (const i of imgs) if (!imgMap.has(i.productId)) imgMap.set(i.productId, i.url);

    const totalAmount = cartRows
      .reduce((s, r) => s + Number(r.price) * r.quantity, 0)
      .toFixed(2);

    const [order] = await db
      .insert(ordersTable)
      .values({
        userId: req.user!.id,
        status: "confirmed",
        totalAmount,
        shippingName: body.data.shippingName,
        shippingAddress: body.data.shippingAddress,
        shippingCity: body.data.shippingCity,
        shippingPostalCode: body.data.shippingPostalCode,
        shippingPhone: body.data.shippingPhone,
      })
      .returning();

    await db.insert(orderItemsTable).values(
      cartRows.map((r) => ({
        orderId: order!.id,
        productId: r.productId,
        productTitle: r.productTitle,
        productImageUrl: imgMap.get(r.productId) ?? "",
        price: r.price,
        quantity: r.quantity,
      })),
    );

    // Decrement stock and clear cart
    for (const r of cartRows) {
      const newStock = Math.max(0, r.stock - r.quantity);
      await db
        .update(productsTable)
        .set({ stock: newStock })
        .where(eq(productsTable.id, r.productId));
    }
    await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, req.user!.id));

    const itemsMap = await loadOrders([order!]);
    res
      .status(201)
      .json(GetMyOrderResponse.parse(serializeOrder(order!, itemsMap.get(order!.id) ?? [])));
  },
);

export default router;
