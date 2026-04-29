import { Router, type IRouter, type Request, type Response } from "express";
import { and, desc, eq, sql } from "drizzle-orm";
import {
  db,
  productsTable,
  reviewsTable,
  usersTable,
} from "@workspace/db";
import {
  ListCategoriesResponse,
  ListProductsQueryParams,
  ListProductsResponse,
  GetProductParams,
  GetProductResponse,
  ListProductReviewsParams,
  ListProductReviewsResponse,
  CreateProductReviewParams,
  CreateProductReviewBody,
  GetHomeSummaryResponse,
  ListFeaturedDealsResponse,
  ListTrendingProductsResponse,
} from "@workspace/api-zod";
import {
  getCategoriesWithCounts,
  getProductDetail,
  listProducts,
} from "../lib/catalog";
import { requireAuth } from "../middlewares/adminMiddleware";

const router: IRouter = Router();

router.get("/categories", async (_req, res): Promise<void> => {
  const cats = await getCategoriesWithCounts();
  res.json(ListCategoriesResponse.parse(cats));
});

router.get("/products", async (req: Request, res: Response): Promise<void> => {
  const parsed = ListProductsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const result = await listProducts(parsed.data);
  res.json(ListProductsResponse.parse(result));
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const params = GetProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const product = await getProductDetail(params.data.id);
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.json(GetProductResponse.parse(product));
});

router.get("/products/:id/reviews", async (req, res): Promise<void> => {
  const params = ListProductReviewsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const rows = await db
    .select({
      id: reviewsTable.id,
      productId: reviewsTable.productId,
      rating: reviewsTable.rating,
      comment: reviewsTable.comment,
      createdAt: reviewsTable.createdAt,
      firstName: usersTable.firstName,
      lastName: usersTable.lastName,
      profileImageUrl: usersTable.profileImageUrl,
    })
    .from(reviewsTable)
    .innerJoin(usersTable, eq(reviewsTable.userId, usersTable.id))
    .where(eq(reviewsTable.productId, params.data.id))
    .orderBy(desc(reviewsTable.createdAt));

  const items = rows.map((r) => ({
    id: r.id,
    productId: r.productId,
    userName: [r.firstName, r.lastName].filter(Boolean).join(" ") || "Buyer",
    userImageUrl: r.profileImageUrl,
    rating: r.rating,
    comment: r.comment,
    createdAt: r.createdAt,
  }));
  res.json(ListProductReviewsResponse.parse(items));
});

router.post(
  "/products/:id/reviews",
  requireAuth,
  async (req: Request, res: Response): Promise<void> => {
    const params = CreateProductReviewParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: params.error.message });
      return;
    }
    const body = CreateProductReviewBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: body.error.message });
      return;
    }

    const [product] = await db
      .select({ id: productsTable.id })
      .from(productsTable)
      .where(eq(productsTable.id, params.data.id));
    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const [review] = await db
      .insert(reviewsTable)
      .values({
        productId: params.data.id,
        userId: req.user!.id,
        rating: body.data.rating,
        comment: body.data.comment,
      })
      .onConflictDoUpdate({
        target: [reviewsTable.productId, reviewsTable.userId],
        set: {
          rating: body.data.rating,
          comment: body.data.comment,
        },
      })
      .returning();

    const [user] = await db
      .select({
        firstName: usersTable.firstName,
        lastName: usersTable.lastName,
        profileImageUrl: usersTable.profileImageUrl,
      })
      .from(usersTable)
      .where(eq(usersTable.id, req.user!.id));

    res.status(201).json({
      id: review!.id,
      productId: review!.productId,
      userName:
        [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Buyer",
      userImageUrl: user?.profileImageUrl ?? null,
      rating: review!.rating,
      comment: review!.comment,
      createdAt: review!.createdAt,
    });
  },
);

router.get("/home-summary", async (_req, res): Promise<void> => {
  const [categories, latest, deals, trending, totalRows] = await Promise.all([
    getCategoriesWithCounts(),
    listProducts({ sort: "newest", limit: 12 }),
    fetchFeaturedDeals(),
    fetchTrending(),
    db
      .select({ value: sql<number>`count(*)::int` })
      .from(productsTable)
      .where(eq(productsTable.isActive, true)),
  ]);
  res.json(
    GetHomeSummaryResponse.parse({
      categories,
      latestProducts: latest.items,
      featuredDeals: deals,
      trending,
      totalProducts: Number(totalRows[0]?.value ?? 0),
    }),
  );
});

router.get("/featured-deals", async (_req, res): Promise<void> => {
  const deals = await fetchFeaturedDeals();
  res.json(ListFeaturedDealsResponse.parse(deals));
});

router.get("/trending", async (_req, res): Promise<void> => {
  const trending = await fetchTrending();
  res.json(ListTrendingProductsResponse.parse(trending));
});

async function fetchFeaturedDeals() {
  // Pick products where originalPrice is set and discount is largest
  const all = await listProducts({ sort: "newest", limit: 100 });
  return all.items
    .filter((p) => p.originalPrice && p.originalPrice > p.price)
    .sort((a, b) => {
      const da = (a.originalPrice! - a.price) / a.originalPrice!;
      const db_ = (b.originalPrice! - b.price) / b.originalPrice!;
      return db_ - da;
    })
    .slice(0, 8);
}

async function fetchTrending() {
  const result = await listProducts({ sort: "newest", limit: 8 });
  return result.items;
}

export default router;
