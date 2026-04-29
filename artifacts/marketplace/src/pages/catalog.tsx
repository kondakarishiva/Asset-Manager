import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { 
  useListProducts, 
  useListCategories, 
  getListProductsQueryKey,
  ListProductsSort,
  ListProductsCondition 
} from "@workspace/api-client-react";
import { ProductCard } from "@/components/product-card";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { PackageSearch, FilterX, Search, SlidersHorizontal } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useDebounce } from "@/hooks/use-debounce";

export default function Catalog({ categorySlug }: { categorySlug?: string }) {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const initialQuery = searchParams.get("q") || "";
  const initialSort = (searchParams.get("sort") as ListProductsSort) || "newest";

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const debouncedSearchQuery = useDebounce(searchQuery, 500);
  const [condition, setCondition] = useState<ListProductsCondition | "all">("all");
  const [sort, setSort] = useState<ListProductsSort>(initialSort);
  const [page, setPage] = useState(1);
  const limit = 12;

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearchQuery, condition, sort, categorySlug]);

  const { data: categoriesData } = useListCategories();
  
  const queryParams = {
    q: debouncedSearchQuery || undefined,
    categorySlug,
    condition: condition !== "all" ? condition as ListProductsCondition : undefined,
    sort,
    limit,
    offset: (page - 1) * limit,
  };

  const { data: productsData, isLoading } = useListProducts(queryParams, {
    query: { queryKey: getListProductsQueryKey(queryParams) }
  });

  const currentCategory = categoriesData?.find(c => c.slug === categorySlug);

  const resetFilters = () => {
    setSearchQuery("");
    setCondition("all");
    setSort("newest");
  };

  const hasFilters = debouncedSearchQuery || condition !== "all" || sort !== "newest";

  const FiltersContent = () => (
    <div className="flex flex-col gap-6">
      <div>
        <h3 className="font-semibold mb-4">Categories</h3>
        <div className="flex flex-col gap-2">
          <Link 
            href="/products" 
            className={`text-sm ${!categorySlug ? 'font-bold text-primary' : 'text-muted-foreground hover:text-foreground'}`}
          >
            All Products
          </Link>
          {categoriesData?.map(cat => (
            <Link 
              key={cat.id} 
              href={`/category/${cat.slug}`}
              className={`text-sm ${categorySlug === cat.slug ? 'font-bold text-primary' : 'text-muted-foreground hover:text-foreground'}`}
            >
              {cat.name} ({cat.productCount})
            </Link>
          ))}
        </div>
      </div>
      
      <Separator />

      <div>
        <h3 className="font-semibold mb-4">Condition</h3>
        <div className="flex flex-col gap-2">
          {["all", "new", "like_new", "good", "fair"].map((cond) => (
            <label key={cond} className="flex items-center gap-2 text-sm cursor-pointer">
              <input 
                type="radio" 
                name="condition" 
                value={cond} 
                checked={condition === cond}
                onChange={(e) => setCondition(e.target.value as any)}
                className="text-primary focus:ring-primary h-4 w-4"
              />
              <span className="capitalize">{cond.replace('_', ' ')}</span>
            </label>
          ))}
        </div>
      </div>

      <Separator />

      <div>
        <h3 className="font-semibold mb-4">Sort By</h3>
        <Select value={sort} onValueChange={(v) => setSort(v as ListProductsSort)}>
          <SelectTrigger>
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest Arrivals</SelectItem>
            <SelectItem value="price_asc">Price: Low to High</SelectItem>
            <SelectItem value="price_desc">Price: High to Low</SelectItem>
            <SelectItem value="popular">Most Popular</SelectItem>
            <SelectItem value="rating">Highest Rated</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {hasFilters && (
        <Button variant="outline" onClick={resetFilters} className="w-full mt-4">
          <FilterX className="mr-2 h-4 w-4" />
          Clear Filters
        </Button>
      )}
    </div>
  );

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
          {currentCategory ? currentCategory.name : "All Products"}
        </h1>
        {debouncedSearchQuery && (
          <p className="text-muted-foreground mt-2">
            Showing results for "{debouncedSearchQuery}"
          </p>
        )}
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden md:block w-64 shrink-0">
          <FiltersContent />
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col gap-6">
          {/* Mobile Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input 
                type="search" 
                placeholder="Search within these products..." 
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <div className="flex items-center gap-2 sm:hidden">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" className="w-full">
                    <SlidersHorizontal className="mr-2 h-4 w-4" />
                    Filters
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[300px] overflow-y-auto">
                  <div className="py-6">
                    <FiltersContent />
                  </div>
                </SheetContent>
              </Sheet>
            </div>
            
            <div className="hidden sm:block md:hidden">
              <Select value={sort} onValueChange={(v) => setSort(v as ListProductsSort)}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest Arrivals</SelectItem>
                  <SelectItem value="price_asc">Price: Low to High</SelectItem>
                  <SelectItem value="price_desc">Price: High to Low</SelectItem>
                  <SelectItem value="popular">Most Popular</SelectItem>
                  <SelectItem value="rating">Highest Rated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Product Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="rounded-xl border bg-card text-card-foreground shadow-sm h-[350px] animate-pulse">
                  <div className="h-[200px] bg-muted/50 rounded-t-xl" />
                  <div className="p-4 space-y-3">
                    <div className="h-4 bg-muted/50 rounded w-1/3" />
                    <div className="h-5 bg-muted/50 rounded w-full" />
                    <div className="h-4 bg-muted/50 rounded w-1/4 mt-4" />
                  </div>
                </div>
              ))}
            </div>
          ) : productsData?.items.length === 0 ? (
            <EmptyState 
              title="No products found"
              description="We couldn't find any products matching your current filters."
              icon={<PackageSearch className="h-10 w-10 text-muted-foreground" />}
              action={
                hasFilters ? (
                  <Button onClick={resetFilters}>Clear Filters</Button>
                ) : (
                  <Button asChild>
                    <Link href="/products">View All Products</Link>
                  </Button>
                )
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {productsData?.items.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {productsData && productsData.total > limit && (
                <div className="flex items-center justify-center gap-2 mt-8 pt-8 border-t">
                  <Button 
                    variant="outline" 
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    Previous
                  </Button>
                  <div className="text-sm text-muted-foreground px-4">
                    Page {page} of {Math.ceil(productsData.total / limit)}
                  </div>
                  <Button 
                    variant="outline" 
                    onClick={() => setPage(p => p + 1)}
                    disabled={page >= Math.ceil(productsData.total / limit)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// Simple debounce hook helper for this file
function useDebounceLocal<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);
  return debouncedValue;
}
