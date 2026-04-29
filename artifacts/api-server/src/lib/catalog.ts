import { and, asc, avg, count, desc, eq, gte, lte, ilike, sql, inArray } from "drizzle-orm";
import {
  db,
  categoriesTable,
  productsTable,
  productImagesTable,
  reviewsTable,
  usersTable,
} from "@workspace/db";

export interface ProductRow {
  id: string;
  title: string;
  description: string;
  price: number;
  originalPrice: number | null;
  condition: "new" | "like_new" | "good" | "fair";
  location: string;
  brand: string;
  categorySlug: string;
  categoryName: string;
  stock: number;
  imageUrl: string;
  rating: number;
  reviewCount: number;
  createdAt: Date;
}

interface ListProductsArgs {
  q?: string;
  categorySlug?: string;
  condition?: "new" | "like_new" | "good" | "fair";
  minPrice?: number;
  maxPrice?: number;
  sort?: "newest" | "price_asc" | "price_desc" | "popular" | "rating";
  limit?: number;
  offset?: number;
  onlyActive?: boolean;
}

export async function listProducts(
  args: ListProductsArgs = {},
): Promise<{ items: ProductRow[]; total: number }> {
  const {
    q,
    categorySlug,
    condition,
    minPrice,
    maxPrice,
    sort = "newest",
    limit = 24,
    offset = 0,
    onlyActive = true,
  } = args;

  const conditions = [] as ReturnType<typeof eq>[];
  if (onlyActive) conditions.push(eq(productsTable.isActive, true));
  if (q) conditions.push(ilike(productsTable.title, `%${q}%`) as never);
  if (categorySlug)
    conditions.push(eq(categoriesTable.slug, categorySlug) as never);
  if (condition) conditions.push(eq(productsTable.condition, condition) as never);
  if (minPrice != null)
    conditions.push(gte(productsTable.price, minPrice.toString()) as never);
  if (maxPrice != null)
    conditions.push(lte(productsTable.price, maxPrice.toString()) as never);

  const where = conditions.length ? and(...conditions) : undefined;

  let orderBy;
  switch (sort) {
    case "price_asc":
      orderBy = asc(productsTable.price);
      break;
    case "price_desc":
      orderBy = desc(productsTable.price);
      break;
    case "popular":
    case "rating":
      orderBy = desc(productsTable.createdAt);
      break;
    default:
      orderBy = desc(productsTable.createdAt);
  }

  const rows = await db
    .select({
      id: productsTable.id,
      title: productsTable.title,
      description: productsTable.description,
      price: productsTable.price,
      originalPrice: productsTable.originalPrice,
      condition: productsTable.condition,
      location: productsTable.location,
      brand: productsTable.brand,
      stock: productsTable.stock,
      createdAt: productsTable.createdAt,
      categorySlug: categoriesTable.slug,
      categoryName: categoriesTable.name,
    })
    .from(productsTable)
    .innerJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(where)
    .orderBy(orderBy)
    .limit(limit)
    .offset(offset);

  const totalRows = await db
    .select({ value: count() })
    .from(productsTable)
    .innerJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(where);
  const total = totalRows[0]?.value ?? 0;

  const productIds = rows.map((r) => r.id);
  const imageMap = await loadFirstImagesMap(productIds);
  const ratingMap = await loadRatingsMap(productIds);

  const items: ProductRow[] = rows.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    price: Number(r.price),
    originalPrice: r.originalPrice == null ? null : Number(r.originalPrice),
    condition: r.condition as ProductRow["condition"],
    location: r.location,
    brand: r.brand,
    categorySlug: r.categorySlug,
    categoryName: r.categoryName,
    stock: r.stock,
    imageUrl: imageMap.get(r.id) ?? "",
    rating: ratingMap.get(r.id)?.rating ?? 0,
    reviewCount: ratingMap.get(r.id)?.count ?? 0,
    createdAt: r.createdAt,
  }));

  return { items, total };
}

export async function loadFirstImagesMap(productIds: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  if (productIds.length === 0) return map;
  const imgs = await db
    .select({
      productId: productImagesTable.productId,
      url: productImagesTable.url,
      sortOrder: productImagesTable.sortOrder,
    })
    .from(productImagesTable)
    .where(inArray(productImagesTable.productId, productIds))
    .orderBy(asc(productImagesTable.sortOrder));
  for (const img of imgs) {
    if (!map.has(img.productId)) map.set(img.productId, img.url);
  }
  return map;
}

export async function loadRatingsMap(
  productIds: string[],
): Promise<Map<string, { rating: number; count: number }>> {
  const map = new Map<string, { rating: number; count: number }>();
  if (productIds.length === 0) return map;
  const rows = await db
    .select({
      productId: reviewsTable.productId,
      avgRating: avg(reviewsTable.rating),
      cnt: count(),
    })
    .from(reviewsTable)
    .where(inArray(reviewsTable.productId, productIds))
    .groupBy(reviewsTable.productId);
  for (const r of rows) {
    map.set(r.productId, {
      rating: r.avgRating ? Number(r.avgRating) : 0,
      count: r.cnt,
    });
  }
  return map;
}

export async function getProductDetail(id: string) {
  const [row] = await db
    .select({
      id: productsTable.id,
      title: productsTable.title,
      description: productsTable.description,
      price: productsTable.price,
      originalPrice: productsTable.originalPrice,
      condition: productsTable.condition,
      location: productsTable.location,
      brand: productsTable.brand,
      stock: productsTable.stock,
      isActive: productsTable.isActive,
      createdAt: productsTable.createdAt,
      categorySlug: categoriesTable.slug,
      categoryName: categoriesTable.name,
      sellerFirstName: usersTable.firstName,
      sellerLastName: usersTable.lastName,
    })
    .from(productsTable)
    .innerJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .innerJoin(usersTable, eq(productsTable.sellerId, usersTable.id))
    .where(eq(productsTable.id, id));

  if (!row) return null;

  const images = await db
    .select({ url: productImagesTable.url })
    .from(productImagesTable)
    .where(eq(productImagesTable.productId, id))
    .orderBy(asc(productImagesTable.sortOrder));

  const ratingMap = await loadRatingsMap([id]);
  const r = ratingMap.get(id);

  const sellerName =
    [row.sellerFirstName, row.sellerLastName].filter(Boolean).join(" ") ||
    "ReNew Seller";

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    price: Number(row.price),
    originalPrice: row.originalPrice == null ? null : Number(row.originalPrice),
    condition: row.condition as ProductRow["condition"],
    location: row.location,
    brand: row.brand,
    categorySlug: row.categorySlug,
    categoryName: row.categoryName,
    stock: row.stock,
    imageUrl: images[0]?.url ?? "",
    rating: r?.rating ?? 0,
    reviewCount: r?.count ?? 0,
    createdAt: row.createdAt,
    images: images.map((i) => i.url),
    sellerName,
    sellerLocation: row.location,
    isActive: row.isActive,
  };
}

export async function getCategoriesWithCounts() {
  const rows = await db
    .select({
      id: categoriesTable.id,
      name: categoriesTable.name,
      slug: categoriesTable.slug,
      icon: categoriesTable.icon,
      sortOrder: categoriesTable.sortOrder,
      productCount: sql<number>`count(${productsTable.id})::int`,
    })
    .from(categoriesTable)
    .leftJoin(
      productsTable,
      and(
        eq(productsTable.categoryId, categoriesTable.id),
        eq(productsTable.isActive, true),
      ),
    )
    .groupBy(categoriesTable.id)
    .orderBy(asc(categoriesTable.sortOrder));

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    icon: r.icon,
    productCount: Number(r.productCount),
  }));
}
