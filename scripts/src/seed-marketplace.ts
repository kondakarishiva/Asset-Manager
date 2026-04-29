import { db, sessionsTable, usersTable, categoriesTable, productsTable, productImagesTable, reviewsTable } from "@workspace/db";
import { eq, sql as drizzleSql } from "drizzle-orm";

async function main() {
  console.log("Seeding marketplace...");

  // 1. Categories
  const categories = [
    { name: "Smartphones", slug: "smartphones", icon: "smartphone", sortOrder: 1 },
    { name: "Laptops", slug: "laptops", icon: "laptop", sortOrder: 2 },
    { name: "Audio", slug: "audio", icon: "headphones", sortOrder: 3 },
    { name: "Cameras", slug: "cameras", icon: "camera", sortOrder: 4 },
    { name: "Accessories", slug: "accessories", icon: "watch", sortOrder: 5 },
  ];

  for (const c of categories) {
    await db
      .insert(categoriesTable)
      .values(c)
      .onConflictDoUpdate({ target: categoriesTable.slug, set: { name: c.name, icon: c.icon, sortOrder: c.sortOrder } });
  }

  // 2. Seller user (a synthetic system seller)
  const sellerEmail = "seller@renew-electronics.in";
  let [seller] = await db.select().from(usersTable).where(eq(usersTable.email, sellerEmail));
  if (!seller) {
    [seller] = await db
      .insert(usersTable)
      .values({
        id: "system-seller",
        email: sellerEmail,
        firstName: "ReNew",
        lastName: "Verified Seller",
        profileImageUrl: null,
        isAdmin: false,
      })
      .returning();
  }

  const cats = await db.select().from(categoriesTable);
  const catBySlug = new Map(cats.map((c) => [c.slug, c]));

  type Seed = {
    title: string;
    description: string;
    brand: string;
    categorySlug: string;
    condition: "new" | "like_new" | "good" | "fair";
    location: string;
    price: number;
    originalPrice: number | null;
    stock: number;
    images: string[];
  };

  const seeds: Seed[] = [
    {
      title: "Apple iPhone 13 (128GB) - Midnight",
      description:
        "Lightly used iPhone 13 in midnight finish. Battery health 92%, no scratches on the display, original box and cable included. Recently serviced at an authorized center.",
      brand: "Apple",
      categorySlug: "smartphones",
      condition: "like_new",
      location: "Bengaluru",
      price: 36999,
      originalPrice: 59900,
      stock: 4,
      images: ["/products/smartphones_1.jpg"],
    },
    {
      title: "Samsung Galaxy S22 5G (256GB) - Phantom Black",
      description:
        "Flagship Samsung Galaxy S22 with the 256GB storage variant. Display is pristine, body has minor scuffs on the corner. Comes with a fresh OEM battery replacement.",
      brand: "Samsung",
      categorySlug: "smartphones",
      condition: "good",
      location: "Mumbai",
      price: 32499,
      originalPrice: 72999,
      stock: 2,
      images: ["/products/smartphones_2.jpg"],
    },
    {
      title: "OnePlus Nord CE 3 Lite (8/128GB)",
      description:
        "OnePlus Nord CE 3 Lite barely used for 3 months. Includes the original 67W SUPERVOOC charger and silicone case. Performance is butter-smooth.",
      brand: "OnePlus",
      categorySlug: "smartphones",
      condition: "like_new",
      location: "Delhi",
      price: 14999,
      originalPrice: 19999,
      stock: 6,
      images: ["/products/smartphones_3.jpg"],
    },
    {
      title: "Apple MacBook Pro 14\" M1 Pro (16GB / 512GB)",
      description:
        "MacBook Pro 14-inch with the M1 Pro chip. 16GB unified memory, 512GB SSD. Cycle count under 60. Original 96W adapter and box included.",
      brand: "Apple",
      categorySlug: "laptops",
      condition: "like_new",
      location: "Bengaluru",
      price: 124999,
      originalPrice: 194900,
      stock: 2,
      images: ["/products/laptops_4.jpg"],
    },
    {
      title: "Dell XPS 13 (i7, 16GB, 512GB)",
      description:
        "Premium Dell XPS 13 ultrabook with the 11th-gen i7 and a stunning InfinityEdge display. Lightweight aluminum chassis, perfect for travel.",
      brand: "Dell",
      categorySlug: "laptops",
      condition: "good",
      location: "Pune",
      price: 64999,
      originalPrice: 129999,
      stock: 3,
      images: ["/products/laptops_5.jpg"],
    },
    {
      title: "Lenovo ThinkPad X1 Carbon Gen 9",
      description:
        "Business-class ThinkPad X1 Carbon. 14-inch matte display, the legendary ThinkPad keyboard, fingerprint reader, and Windows 11 Pro pre-installed.",
      brand: "Lenovo",
      categorySlug: "laptops",
      condition: "good",
      location: "Hyderabad",
      price: 78999,
      originalPrice: 165000,
      stock: 1,
      images: ["/products/laptops_6.jpg"],
    },
    {
      title: "Sony WH-1000XM4 Wireless Headphones",
      description:
        "Industry-leading noise cancellation. Up to 30 hours battery life. Comes with carry case and 3.5mm cable. Sound is as crisp as new.",
      brand: "Sony",
      categorySlug: "audio",
      condition: "like_new",
      location: "Chennai",
      price: 14999,
      originalPrice: 29990,
      stock: 5,
      images: ["/products/audio_7.jpg"],
    },
    {
      title: "Apple AirPods Pro (2nd Gen) with MagSafe Case",
      description:
        "Active Noise Cancellation, Adaptive Transparency, and Spatial Audio. Original case and Lightning cable. Tips replaced with fresh OEM ear tips.",
      brand: "Apple",
      categorySlug: "audio",
      condition: "like_new",
      location: "Bengaluru",
      price: 16499,
      originalPrice: 26900,
      stock: 4,
      images: ["/products/audio_8.jpg"],
    },
    {
      title: "JBL Charge 5 Portable Bluetooth Speaker",
      description:
        "Powerful portable Bluetooth speaker with 20-hour battery life and IP67 waterproof rating. Doubles as a power bank for your phone.",
      brand: "JBL",
      categorySlug: "audio",
      condition: "good",
      location: "Mumbai",
      price: 9999,
      originalPrice: 17999,
      stock: 7,
      images: ["/products/audio_9.jpg"],
    },
    {
      title: "Canon EOS 200D Mark II DSLR with 18-55mm Kit Lens",
      description:
        "Beginner-friendly DSLR with a 24.1MP sensor, vari-angle touchscreen, and 4K video. Less than 5,000 shutter actuations.",
      brand: "Canon",
      categorySlug: "cameras",
      condition: "good",
      location: "Kolkata",
      price: 32999,
      originalPrice: 54995,
      stock: 2,
      images: ["/products/cameras_10.jpg"],
    },
    {
      title: "Sony Alpha ZV-E10 Mirrorless Camera Body",
      description:
        "Compact mirrorless camera designed for vloggers. Includes a flip-out screen, directional 3-capsule mic, and excellent autofocus.",
      brand: "Sony",
      categorySlug: "cameras",
      condition: "like_new",
      location: "Bengaluru",
      price: 49999,
      originalPrice: 70990,
      stock: 1,
      images: ["/products/cameras_11.jpg"],
    },
    {
      title: "Apple Watch Series 8 GPS 45mm Aluminum",
      description:
        "Always-on Retina display, advanced health sensors, and crash detection. Comes with the original sport band and charging puck.",
      brand: "Apple",
      categorySlug: "accessories",
      condition: "like_new",
      location: "Pune",
      price: 24999,
      originalPrice: 45900,
      stock: 3,
      images: ["/products/accessories_12.jpg"],
    },
    {
      title: "Apple iPad (10th Gen) 64GB Wi-Fi - Silver",
      description:
        "10.9-inch Liquid Retina display, A14 Bionic chip, USB-C. Pristine condition, includes original charger and box.",
      brand: "Apple",
      categorySlug: "accessories",
      condition: "good",
      location: "Delhi",
      price: 26999,
      originalPrice: 39900,
      stock: 4,
      images: ["/products/accessories_13.jpg"],
    },
    {
      title: "Nintendo Switch OLED Console - White Joy-Con",
      description:
        "7-inch OLED display, 64GB internal storage, enhanced audio. Two extra games (Mario Kart 8 Deluxe, Zelda: TOTK) included.",
      brand: "Nintendo",
      categorySlug: "accessories",
      condition: "like_new",
      location: "Mumbai",
      price: 28999,
      originalPrice: 37999,
      stock: 2,
      images: ["/products/accessories_14.jpg"],
    },
  ];

  // Wipe existing products to keep seed deterministic
  await db.delete(reviewsTable);
  await db.delete(productImagesTable);
  await db.delete(productsTable);

  for (const s of seeds) {
    const cat = catBySlug.get(s.categorySlug);
    if (!cat) {
      console.warn(`Skipping ${s.title}: unknown category ${s.categorySlug}`);
      continue;
    }
    const [product] = await db
      .insert(productsTable)
      .values({
        sellerId: seller.id,
        title: s.title,
        description: s.description,
        brand: s.brand,
        categoryId: cat.id,
        condition: s.condition,
        location: s.location,
        price: s.price.toString(),
        originalPrice: s.originalPrice == null ? null : s.originalPrice.toString(),
        stock: s.stock,
        isActive: true,
      })
      .returning();
    if (s.images.length) {
      await db.insert(productImagesTable).values(
        s.images.map((url, idx) => ({
          productId: product!.id,
          url,
          sortOrder: idx,
        })),
      );
    }
  }

  console.log("Seed complete.");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
