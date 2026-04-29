import { Link } from "wouter";
import { formatCurrency, formatDiscount } from "@/lib/format";
import { Product } from "@workspace/api-client-react";
import { Star, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AspectRatio } from "@/components/ui/aspect-ratio";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const discount = formatDiscount(product.price, product.originalPrice);

  const conditionLabels: Record<string, string> = {
    new: "Brand New",
    like_new: "Like New",
    good: "Good",
    fair: "Fair",
  };

  const conditionColors: Record<string, string> = {
    new: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
    like_new: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
    good: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
    fair: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
  };

  return (
    <Link href={`/products/${product.id}`}>
      <Card className="group h-full overflow-hidden flex flex-col hover-elevate transition-all duration-300 border-border/50 hover:border-primary/50 cursor-pointer">
        <div className="relative">
          <AspectRatio ratio={1}>
            <img
              src={product.imageUrl}
              alt={product.title}
              className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
            />
          </AspectRatio>
          {discount && (
            <Badge className="absolute top-2 left-2 bg-secondary text-secondary-foreground font-bold px-2 py-1 shadow-sm">
              {discount}
            </Badge>
          )}
          <Badge 
            variant="outline" 
            className={`absolute bottom-2 left-2 font-semibold shadow-sm ${conditionColors[product.condition] || ""}`}
          >
            {conditionLabels[product.condition] || product.condition}
          </Badge>
        </div>
        <CardContent className="p-4 flex-1 flex flex-col gap-2">
          <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
            {product.brand}
          </div>
          <h3 className="font-semibold text-base line-clamp-2 leading-tight group-hover:text-primary transition-colors">
            {product.title}
          </h3>
          
          <div className="flex items-center gap-1 text-sm mt-auto">
            <Star className="h-4 w-4 fill-secondary text-secondary" />
            <span className="font-medium">{product.rating.toFixed(1)}</span>
            <span className="text-muted-foreground">({product.reviewCount})</span>
          </div>

          <div className="flex items-end gap-2 mt-1">
            <span className="text-lg font-bold text-foreground">
              {formatCurrency(product.price)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-sm text-muted-foreground line-through mb-0.5">
                {formatCurrency(product.originalPrice)}
              </span>
            )}
          </div>
          
          <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
            <ShieldCheck className="h-3 w-3 text-primary" />
            ReNew Certified
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
