import { useLocation, useParams, Link } from "wouter";
import { 
  useGetProduct, 
  useListProductReviews, 
  useCreateProductReview, 
  useAddCartItem,
  getGetProductQueryKey,
  getListProductReviewsQueryKey,
  getGetCartQueryKey
} from "@workspace/api-client-react";
import { useAuth } from "@workspace/replit-auth-web";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency, formatDiscount } from "@/lib/format";
import { useToast } from "@/hooks/use-toast";
import { 
  Star, 
  ShieldCheck, 
  Truck, 
  RotateCcw, 
  MapPin, 
  ShoppingCart, 
  CreditCard,
  User,
  MessageSquare
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";

export default function ProductDetail() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { isAuthenticated, login } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  const { data: product, isLoading } = useGetProduct(id!, {
    query: { enabled: !!id, queryKey: getGetProductQueryKey(id!) }
  });

  const { data: reviews } = useListProductReviews(id!, {
    query: { enabled: !!id, queryKey: getListProductReviewsQueryKey(id!) }
  });

  const { mutate: addToCart, isPending: isAddingToCart } = useAddCartItem({
    mutation: {
      onSuccess: () => {
        toast({
          title: "Added to cart",
          description: `${product?.title} added to your cart.`
        });
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
      },
      onError: (err) => {
        toast({
          variant: "destructive",
          title: "Failed to add to cart",
          description: err.error || "An error occurred"
        });
      }
    }
  });

  const { mutate: createReview, isPending: isCreatingReview } = useCreateProductReview({
    mutation: {
      onSuccess: () => {
        toast({
          title: "Review submitted",
          description: "Thank you for your feedback!"
        });
        setReviewComment("");
        setReviewRating(5);
        queryClient.invalidateQueries({ queryKey: getListProductReviewsQueryKey(id!) });
        queryClient.invalidateQueries({ queryKey: getGetProductQueryKey(id!) });
      },
      onError: (err) => {
        toast({
          variant: "destructive",
          title: "Failed to submit review",
          description: err.error || "An error occurred"
        });
      }
    }
  });

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="grid md:grid-cols-2 gap-12 animate-pulse">
          <div className="space-y-4">
            <div className="aspect-square bg-muted/50 rounded-xl" />
            <div className="flex gap-4">
              {[1, 2, 3, 4].map(i => <div key={i} className="w-20 h-20 bg-muted/50 rounded-lg" />)}
            </div>
          </div>
          <div className="space-y-6">
            <div className="h-10 bg-muted/50 rounded w-3/4" />
            <div className="h-6 bg-muted/50 rounded w-1/4" />
            <div className="h-12 bg-muted/50 rounded w-1/3" />
            <div className="h-32 bg-muted/50 rounded w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) return <div className="text-center py-20 text-muted-foreground">Product not found.</div>;

  const currentImage = activeImage || product.imageUrl;
  const allImages = [product.imageUrl, ...(product.images || [])].filter((v, i, a) => a.indexOf(v) === i);
  const discount = formatDiscount(product.price, product.originalPrice);

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      toast({
        title: "Please log in",
        description: "You must be logged in to add items to your cart."
      });
      login();
      return;
    }
    addToCart({ data: { productId: product.id, quantity: 1 } });
  };

  const handleBuyNow = () => {
    if (!isAuthenticated) {
      toast({
        title: "Please log in",
        description: "You must be logged in to purchase."
      });
      login();
      return;
    }
    addToCart({ data: { productId: product.id, quantity: 1 } });
    setLocation("/cart");
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      login();
      return;
    }
    if (!reviewComment.trim()) return;
    createReview({ id: product.id, data: { rating: reviewRating, comment: reviewComment } });
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Breadcrumbs */}
      <nav className="flex text-sm text-muted-foreground mb-8">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span className="mx-2">/</span>
        <Link href={`/category/${product.categorySlug}`} className="hover:text-foreground capitalize">{product.categoryName}</Link>
        <span className="mx-2">/</span>
        <span className="text-foreground truncate max-w-[200px]">{product.title}</span>
      </nav>

      <div className="grid md:grid-cols-2 gap-12 lg:gap-16 mb-16">
        {/* Gallery */}
        <div className="space-y-4">
          <div className="aspect-square rounded-2xl border bg-card overflow-hidden">
            <img src={currentImage} alt={product.title} className="w-full h-full object-contain p-8" />
          </div>
          {allImages.length > 1 && (
            <div className="flex gap-4 overflow-x-auto pb-2">
              {allImages.map((img, i) => (
                <button 
                  key={i} 
                  onClick={() => setActiveImage(img)}
                  className={`w-20 h-20 shrink-0 rounded-lg border-2 overflow-hidden transition-all ${currentImage === img ? 'border-primary ring-2 ring-primary/20' : 'border-border/50 opacity-70 hover:opacity-100'}`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col">
          <div className="mb-2">
            <span className="text-sm font-bold text-primary tracking-wider uppercase">{product.brand}</span>
          </div>
          <h1 className="text-3xl lg:text-4xl font-bold tracking-tight mb-4">{product.title}</h1>
          
          <div className="flex items-center gap-4 mb-6">
            <div className="flex items-center gap-1">
              <Star className="h-5 w-5 fill-secondary text-secondary" />
              <span className="font-bold">{product.rating.toFixed(1)}</span>
              <a href="#reviews" className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4">
                ({product.reviewCount} reviews)
              </a>
            </div>
            <Separator orientation="vertical" className="h-5" />
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-bold uppercase tracking-wider">
              {product.condition.replace('_', ' ')}
            </Badge>
          </div>

          <div className="mb-8 p-6 rounded-xl border bg-muted/20">
            <div className="flex items-end gap-3 mb-2">
              <span className="text-4xl font-black text-foreground">{formatCurrency(product.price)}</span>
              {product.originalPrice && product.originalPrice > product.price && (
                <>
                  <span className="text-lg text-muted-foreground line-through mb-1">
                    {formatCurrency(product.originalPrice)}
                  </span>
                  {discount && (
                    <Badge className="mb-1.5 bg-secondary text-secondary-foreground font-bold hover:bg-secondary">
                      {discount}
                    </Badge>
                  )}
                </>
              )}
            </div>
            <p className="text-sm text-muted-foreground">Inclusive of all taxes</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            <Button 
              size="lg" 
              variant="outline" 
              className="h-14 text-base font-bold"
              onClick={handleAddToCart}
              disabled={isAddingToCart || product.stock === 0}
            >
              <ShoppingCart className="mr-2 h-5 w-5" />
              {product.stock === 0 ? "Out of Stock" : "Add to Cart"}
            </Button>
            <Button 
              size="lg" 
              className="h-14 text-base font-bold shadow-lg"
              onClick={handleBuyNow}
              disabled={product.stock === 0}
            >
              <CreditCard className="mr-2 h-5 w-5" />
              Buy Now
            </Button>
          </div>

          <div className="space-y-6 flex-1">
            <div className="grid grid-cols-2 gap-4 p-4 rounded-lg bg-card border">
              <div className="flex flex-col gap-1">
                <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                  <User className="h-4 w-4" /> Seller
                </span>
                <span className="font-medium">{product.sellerName}</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" /> Ships from
                </span>
                <span className="font-medium">{product.sellerLocation}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-y py-6">
              <div className="flex flex-col items-center text-center gap-2">
                <ShieldCheck className="h-8 w-8 text-primary" />
                <span className="text-sm font-medium">ReNew Certified</span>
              </div>
              <div className="flex flex-col items-center text-center gap-2">
                <RotateCcw className="h-8 w-8 text-primary" />
                <span className="text-sm font-medium">7 Days Return</span>
              </div>
              <div className="flex flex-col items-center text-center gap-2">
                <Truck className="h-8 w-8 text-primary" />
                <span className="text-sm font-medium">Free Delivery</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Details & Reviews */}
      <div className="grid lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2">
          <h2 className="text-2xl font-bold mb-6">Product Description</h2>
          <div className="prose dark:prose-invert max-w-none text-muted-foreground">
            {product.description.split('\n').map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
        </div>
        
        <div id="reviews" className="lg:col-span-1">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            Reviews <Badge variant="secondary">{product.reviewCount}</Badge>
          </h2>

          {isAuthenticated ? (
            <form onSubmit={handleReviewSubmit} className="mb-8 p-6 rounded-xl border bg-muted/10 space-y-4">
              <h3 className="font-semibold text-sm uppercase tracking-wide">Write a review</h3>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button 
                    key={star} 
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="focus:outline-none"
                  >
                    <Star className={`h-6 w-6 transition-colors ${star <= reviewRating ? 'fill-secondary text-secondary' : 'text-muted stroke-1'}`} />
                  </button>
                ))}
              </div>
              <Textarea 
                placeholder="What did you think about this product?" 
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                className="resize-none h-24"
                required
              />
              <Button type="submit" disabled={isCreatingReview || !reviewComment.trim()} className="w-full">
                Submit Review
              </Button>
            </form>
          ) : (
            <div className="mb-8 p-6 rounded-xl border bg-muted/10 text-center">
              <MessageSquare className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground mb-4">Log in to share your thoughts with other shoppers.</p>
              <Button onClick={() => login()} variant="outline" className="w-full">Log in to Review</Button>
            </div>
          )}

          <div className="space-y-6">
            {reviews?.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">No reviews yet. Be the first to review!</p>
            ) : (
              reviews?.map((review) => (
                <div key={review.id} className="flex gap-4">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={review.userImageUrl || undefined} />
                    <AvatarFallback>{review.userName.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-sm">{review.userName}</h4>
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(review.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                    <div className="flex items-center">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star key={star} className={`h-3 w-3 ${star <= review.rating ? 'fill-secondary text-secondary' : 'text-muted'}`} />
                      ))}
                    </div>
                    <p className="text-sm text-foreground/90 mt-2">{review.comment}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
