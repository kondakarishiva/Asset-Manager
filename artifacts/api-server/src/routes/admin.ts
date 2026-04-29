import { Router, type IRouter, type Request, type Response } from "express";
import { and, asc, count, desc, eq, sql, sum } from "drizzle-orm";
import {
  db,
  productsTable,
  productImagesTable,
  categoriesTable,
  ordersTable,
  orderItemsTable,
  reviewsTable,
  usersTable,
} from "@workspace/db";
import {
  AdminGetStatsResponse,
  AdminListProductsResponse,
  AdminCreateProductBody,
  AdminUpdateProductBody,
  AdminUpdateProductParams,
  AdminDeleteProductParams,
  AdminListOrdersResponse,
  AdminUpdateOrderStatusBody,
  AdminUpdateOrderStatusParams,
  AdminUpdateOrderStatusResponse,
  AdminListReviewsResponse,
  AdminDeleteReviewParams,
  GetProductResponse,
} from "@workspace/api-zod";
import { requireAdmin } from "../middlewares/adminMiddleware";
import {
  getProductDetail,
  listProducts,
} from "../lib/catalog";

const router: IRouter = Router();

router.use("/admin", requireAdmin);

router.get("/admin/stats", async (_req, res): Promise<void> => {
  const [
    totalUsersR,
    totalProductsR,
    activeProductsR,
    totalOrdersR,
    pendingOrdersR,
    totalRevenueR,
    totalReviewsR,
    recentOrdersRows,
    topCatsRows,
  ] = await Promise.all([
    db.select({ value: count() }).from(usersTable),
    db.select({ value: count() }).from(productsTable),
    db
      .select({ value: count() })
      .from(productsTable)
      .where(eq(productsTable.isActive, true)),
    db.select({ value: count() }).from(ordersTable),
    db
      .select({ value: count() })
      .from(ordersTable)
      .where(eq(ordersTable.status, "pending")),
    db.select({ value: sum(ordersTable.totalAmount) }).from(ordersTable),
    db.select({ value: count() }).from(reviewsTable),
    db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt)).limit(5),
    db
      .select({
        name: categoriesTable.name,
        slug: categoriesTable.slug,
        cnt: count(productsTable.id),
      })
      .from(categoriesTable)
      .leftJoin(productsTable, eq(productsTable.categoryId, categoriesTable.id))
      .groupBy(categoriesTable.id)
      .orderBy(desc(count(productsTable.id)))
      .limit(5),
  ]);

  // Build recent orders with items
  const orderIds = recentOrdersRows.map((o) => o.id);
  const itemsMap = new Map<string, any[]>();
  if (orderIds.length) {
    const items = await db
      .select()
      .from(orderItemsTable)
      .where(sql`${orderItemsTable.orderId} = ANY(${orderIds})`);
    for (const i of items) {
      const arr = itemsMap.get(i.orderId) ?? [];
      arr.push({
        id: i.id,
        productId: i.productId,
        productTitle: i.productTitle,
        productImageUrl: i.productImageUrl,
        price: Number(i.price),
        quantity: i.quantity,
      });
      itemsMap.set(i.orderId, arr);
    }
  }

  res.json(
    AdminGetStatsResponse.parse({
      totalUsers: totalUsersR[0]?.value ?? 0,
      totalProducts: totalProductsR[0]?.value ?? 0,
      activeProducts: activeProductsR[0]?.value ?? 0,
      totalOrders: totalOrdersR[0]?.value ?? 0,
      pendingOrders: pendingOrdersR[0]?.value ?? 0,
      totalRevenue: totalRevenueR[0]?.value ? Number(totalRevenueR[0].value) : 0,
      totalReviews: totalReviewsR[0]?.value ?? 0,
      recentOrders: recentOrdersRows.map((o) => ({
        id: o.id,
        status: o.status,
        totalAmount: Number(o.totalAmount),
        shippingName: o.shippingName,
        shippingAddress: o.shippingAddress,
        shippingCity: o.shippingCity,
        shippingPostalCode: o.shippingPostalCode,
        shippingPhone: o.shippingPhone,
        items: itemsMap.get(o.id) ?? [],
        createdAt: o.createdAt,
      })),
      topCategories: topCatsRows.map((c) => ({
        name: c.name,
        slug: c.slug,
        count: Number(c.cnt),
      })),
    }),
  );
});

router.get("/admin/products", async (_req, res): Promise<void> => {
  const result = await listProducts({ limit: 200, onlyActive: false });
  res.json(AdminListProductsResponse.parse(result.items));
});

async function ensureCategory(slug: string) {
  const [cat] = await db
    .select()
    .from(categoriesTable)
    .where(eq(categoriesTable.slug, slug));
  return cat;
}

router.post(
  "/admin/products",
  async (req: Request, res: Response): Promise<void> => {
    const body = AdminCreateProductBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: body.error.message });
      return;
    }
    const cat = await ensureCategory(body.data.categorySlug);
    if (!cat) {
      res.status(400).json({ error: "Unknown category" });
      return;
    }

    const [created] = await db
      .insert(productsTable)
      .values({
        sellerId: req.user!.id,
        title: body.data.title,
        description: body.data.description,
        brand: body.data.brand,
        categoryId: cat.id,
        condition: body.data.condition,
        location: body.data.location,
        price: body.data.price.toString(),
        originalPrice:
          body.data.originalPrice == null
            ? null
            : body.data.originalPrice.toString(),
        stock: body.data.stock,
        isActive: body.data.isActive ?? true,
      })
      .returning();

    if (body.data.images.length) {
      await db.insert(productImagesTable).values(
        body.data.images.map((url, idx) => ({
          productId: created!.id,
          url,
          sortOrder: idx,
        })),
      );
    }

    const detail = await getProductDetail(created!.id);
    res.status(201).json(GetProductResponse.parse(detail));
  },
);

router.patch(
  "/admin/products/:id",
  async (req: Request, res: Response): Promise<void> => {
    const params = AdminUpdateProductParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const body = AdminUpdateProductBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: body.error.message });
      return;
    }
    const cat = await ensureCategory(body.data.categorySlug);
    if (!cat) {
      res.status(400).json({ error: "Unknown category" });
      return;
    }

    const [updated] = await db
      .update(productsTable)
      .set({
        title: body.data.title,
        description: body.data.description,
        brand: body.data.brand,
        categoryId: cat.id,
        condition: body.data.condition,
        location: body.data.location,
        price: body.data.price.toString(),
        originalPrice:
          body.data.originalPrice == null
            ? null
            : body.data.originalPrice.toString(),
        stock: body.data.stock,
        isActive: body.data.isActive ?? true,
      })
      .where(eq(productsTable.id, params.data.id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    await db
      .delete(productImagesTable)
      .where(eq(productImagesTable.productId, params.data.id));
    if (body.data.images.length) {
      await db.insert(productImagesTable).values(
        body.data.images.map((url, idx) => ({
          productId: params.data.id,
          url,
          sortOrder: idx,
        })),
      );
    }

    const detail = await getProductDetail(params.data.id);
    res.json(GetProductResponse.parse(detail));
  },
);

router.delete(
  "/admin/products/:id",
  async (req: Request, res: Response): Promise<void> => {
    const params = AdminDeleteProductParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const result = await db
      .delete(productsTable)
      .where(eq(productsTable.id, params.data.id))
      .returning({ id: productsTable.id });
    if (result.length === 0) {
      res.status(404).json({ error: "Product not found" });
      return;
    }
    res.sendStatus(204);
  },
);

router.get("/admin/orders", async (_req, res): Promise<void> => {
  const orders = await db
    .select()
    .from(ordersTable)
    .orderBy(desc(ordersTable.createdAt));
  const orderIds = orders.map((o) => o.id);
  const itemsMap = new Map<string, any[]>();
  if (orderIds.length) {
    const items = await db
      .select()
      .from(orderItemsTable)
      .where(sql`${orderItemsTable.orderId} = ANY(${orderIds})`);
    for (const i of items) {
      const arr = itemsMap.get(i.orderId) ?? [];
      arr.push({
        id: i.id,
        productId: i.productId,
        productTitle: i.productTitle,
        productImageUrl: i.productImageUrl,
        price: Number(i.price),
        quantity: i.quantity,
      });
      itemsMap.set(i.orderId, arr);
    }
  }
  res.json(
    AdminListOrdersResponse.parse(
      orders.map((o) => ({
        id: o.id,
        status: o.status,
        totalAmount: Number(o.totalAmount),
        shippingName: o.shippingName,
        shippingAddress: o.shippingAddress,
        shippingCity: o.shippingCity,
        shippingPostalCode: o.shippingPostalCode,
        shippingPhone: o.shippingPhone,
        items: itemsMap.get(o.id) ?? [],
        createdAt: o.createdAt,
      })),
    ),
  );
});

router.patch(
  "/admin/orders/:id/status",
  async (req: Request, res: Response): Promise<void> => {
    const params = AdminUpdateOrderStatusParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const body = AdminUpdateOrderStatusBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: body.error.message });
      return;
    }
    const [updated] = await db
      .update(ordersTable)
      .set({ status: body.data.status })
      .where(eq(ordersTable.id, params.data.id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: "Order not found" });
      return;
    }
    const items = await db
      .select()
      .from(orderItemsTable)
      .where(eq(orderItemsTable.orderId, updated.id));
    res.json(
      AdminUpdateOrderStatusResponse.parse({
        id: updated.id,
        status: updated.status,
        totalAmount: Number(updated.totalAmount),
        shippingName: updated.shippingName,
        shippingAddress: updated.shippingAddress,
        shippingCity: updated.shippingCity,
        shippingPostalCode: updated.shippingPostalCode,
        shippingPhone: updated.shippingPhone,
        items: items.map((i) => ({
          id: i.id,
          productId: i.productId,
          productTitle: i.productTitle,
          productImageUrl: i.productImageUrl,
          price: Number(i.price),
          quantity: i.quantity,
        })),
        createdAt: updated.createdAt,
      }),
    );
  },
);

router.get("/admin/reviews", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: reviewsTable.id,
      productId: reviewsTable.productId,
      rating: reviewsTable.rating,
      comment: reviewsTable.comment,
      createdAt: reviewsTable.createdAt,
      productTitle: productsTable.title,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      profileImageUrl: usersTable.profileImageUrl,
    })
    .from(reviewsTable)
    .innerJoin(productsTable, eq(reviewsTable.productId, productsTable.id))
    .innerJoin(usersTable, eq(reviewsTable.userId, usersTable.id))
    .orderBy(desc(reviewsTable.createdAt));

  res.json(
    AdminListReviewsResponse.parse(
      rows.map((r) => ({
        id: r.id,
        productId: r.productId,
        userName: [r.firstName, r.lastName].filter(Boolean).join(" ") || "Buyer",
        userImageUrl: r.profileImageUrl,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt,
        productTitle: r.productTitle,
      })),
    ),
  );
});

router.delete(
  "/admin/reviews/:id",
  async (req: Request, res: Response): Promise<void> => {
    const params = AdminDeleteReviewParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    await db.delete(reviewsTable).where(eq(reviewsTable.id, params.data.id));
    res.sendStatus(204);
  },
);

export default router;
