import { useGetHomeSummary } from "@workspace/api-client-react";
import { ProductCard } from "@/components/product-card";
import { CategoryIcon } from "@/components/category-icon";
import { Link } from "wouter";
import { ShieldCheck, Truck, RotateCcw, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  const { data, isLoading } = useGetHomeSummary();

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="flex-1 flex flex-col">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary/10 via-background to-secondary/10 py-16 md:py-24">
        <div className="container mx-auto px-4 grid md:grid-cols-2 gap-12 items-center">
          <div className="flex flex-col gap-6 animate-in slide-in-from-left-4 duration-700 fade-in">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary w-fit text-sm font-bold">
              <ShieldCheck className="h-4 w-4" />
              100% Certified Refurbished
            </div>
            <h1 className="text-4xl md:text-6xl font-black leading-tight text-foreground">
              Premium Tech.<br />
              <span className="text-primary">Fraction of the Price.</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-lg">
              Shop top-tier smartphones, laptops, and more. Rigorously tested, fully certified, and backed by our 1-year warranty.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Button asChild size="lg" className="h-12 px-8 text-base font-bold shadow-lg hover:shadow-xl transition-all">
                <Link href="/products">Shop All Products</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-12 px-8 text-base font-bold">
                <Link href="/category/smartphones">Browse Phones</Link>
              </Button>
            </div>
          </div>
          <div className="relative animate-in slide-in-from-right-8 duration-1000 fade-in">
            <div className="aspect-[4/3] rounded-2xl bg-gradient-to-br from-primary/20 to-secondary/20 p-8 flex items-center justify-center overflow-hidden relative shadow-2xl">
              <div className="absolute inset-0 bg-white/40 dark:bg-black/40 backdrop-blur-3xl"></div>
              {data.featuredDeals[0] && (
                <div className="relative z-10 w-full max-w-sm transform rotate-[-5deg] hover:rotate-0 transition-transform duration-500">
                  <ProductCard product={data.featuredDeals[0]} />
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features Strip */}
      <section className="border-y bg-muted/30">
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-border">
            <div className="flex flex-col items-center gap-3 p-4">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-lg">40-Point Inspection</h3>
              <p className="text-sm text-muted-foreground">Every device passes strict quality checks.</p>
            </div>
            <div className="flex flex-col items-center gap-3 p-4">
              <div className="h-12 w-12 rounded-full bg-secondary/10 flex items-center justify-center text-secondary-foreground">
                <Truck className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-lg">Free Express Delivery</h3>
              <p className="text-sm text-muted-foreground">Fast, insured shipping across India.</p>
            </div>
            <div className="flex flex-col items-center gap-3 p-4">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <RotateCcw className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-lg">7-Day Easy Returns</h3>
              <p className="text-sm text-muted-foreground">Not satisfied? Return it with zero hassle.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-16 container mx-auto px-4">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Shop by Category</h2>
            <p className="text-muted-foreground mt-1">Find exactly what you're looking for</p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {data.categories.map((cat, i) => (
            <Link key={cat.id} href={`/category/${cat.slug}`}>
              <div 
                className="group flex flex-col items-center justify-center gap-4 p-6 rounded-xl border bg-card hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all cursor-pointer hover-elevate shadow-sm animate-in fade-in zoom-in"
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <CategoryIcon name={cat.icon} className="h-10 w-10 text-primary group-hover:text-primary-foreground transition-colors" />
                <div className="text-center">
                  <h3 className="font-bold">{cat.name}</h3>
                  <p className="text-xs text-muted-foreground group-hover:text-primary-foreground/80">{cat.productCount} items</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Deals */}
      {data.featuredDeals.length > 0 && (
        <section className="py-16 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="flex items-end justify-between mb-8">
              <div>
                <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                  <span className="text-secondary-foreground text-2xl">🔥</span> Top Deals
                </h2>
                <p className="text-muted-foreground mt-1">Massive savings on premium devices</p>
              </div>
              <Button variant="ghost" asChild className="hidden sm:flex group">
                <Link href="/products?sort=price_asc">
                  View all <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {data.featuredDeals.map((product, i) => (
                <div key={product.id} className="animate-in fade-in slide-in-from-bottom-4" style={{ animationDelay: `${i * 100}ms` }}>
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Trending */}
      {data.trending.length > 0 && (
        <section className="py-16 container mx-auto px-4">
          <div className="flex items-end justify-between mb-8">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Trending Now</h2>
              <p className="text-muted-foreground mt-1">What everyone is buying</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {data.trending.map((product, i) => (
              <div key={product.id} className="animate-in fade-in slide-in-from-bottom-4" style={{ animationDelay: `${i * 100}ms` }}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Brand Statement */}
      <section className="py-24 bg-primary text-primary-foreground">
        <div className="container mx-auto px-4 text-center max-w-3xl">
          <ShieldCheck className="h-16 w-16 mx-auto mb-6 opacity-80" />
          <h2 className="text-3xl md:text-5xl font-black mb-6">Give Tech a Second Life.</h2>
          <p className="text-lg md:text-xl opacity-90 leading-relaxed mb-8">
            Every year, millions of perfectly good electronics end up in landfills. By choosing ReNew, you're not just saving money—you're making a sustainable choice for the planet. Same premium experience, zero guilt.
          </p>
          <Button asChild size="lg" variant="secondary" className="h-12 px-8 text-base font-bold shadow-xl hover:shadow-2xl transition-all">
            <Link href="/products">Shop the Catalog</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
