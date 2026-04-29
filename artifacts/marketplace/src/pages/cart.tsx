import { useGetCart, useUpdateCartItem, useRemoveCartItem, useClearCart, getGetCartQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@workspace/replit-auth-web";
import { formatCurrency } from "@/lib/format";
import { Link, useLocation } from "wouter";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ShoppingCart, Trash2, Plus, Minus, ArrowRight, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";

export default function Cart() {
  const { isAuthenticated, login } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: cart, isLoading } = useGetCart({
    query: { enabled: isAuthenticated }
  });

  const { mutate: updateQuantity } = useUpdateCartItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Error", description: err.error });
      }
    }
  });

  const { mutate: removeItem } = useRemoveCartItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Error", description: err.error });
      }
    }
  });

  const { mutate: clearCart } = useClearCart({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
      }
    }
  });

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-16">
        <EmptyState 
          title="Your cart is waiting"
          description="Log in to view your cart and checkout your items."
          icon={<ShoppingCart className="h-10 w-10 text-muted-foreground" />}
          action={<Button onClick={() => login()}>Log in</Button>}
        />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted/50 rounded w-1/4 mb-8"></div>
          {[1, 2].map(i => <div key={i} className="h-32 bg-muted/50 rounded-xl"></div>)}
        </div>
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16">
        <EmptyState 
          title="Your cart is empty"
          description="Looks like you haven't added anything to your cart yet."
          icon={<Package className="h-10 w-10 text-muted-foreground" />}
          action={
            <Button asChild>
              <Link href="/products">Continue Shopping</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Shopping Cart</h1>
      
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {cart.items.map((item) => (
            <Card key={item.id}>
              <CardContent className="p-4 flex flex-col sm:flex-row items-center gap-4">
                <Link href={`/products/${item.productId}`} className="shrink-0">
                  <div className="h-24 w-24 rounded-lg bg-muted/20 border p-2 flex items-center justify-center">
                    <img src={item.productImageUrl} alt={item.productTitle} className="max-h-full max-w-full object-contain" />
                  </div>
                </Link>
                <div className="flex-1 text-center sm:text-left">
                  <Link href={`/products/${item.productId}`} className="font-semibold hover:text-primary transition-colors line-clamp-2">
                    {item.productTitle}
                  </Link>
                  <div className="text-lg font-bold mt-1">{formatCurrency(item.price)}</div>
                  {item.stock < 5 && (
                    <div className="text-xs text-destructive mt-1">Only {item.stock} left in stock</div>
                  )}
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center rounded-lg border bg-background">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-none"
                      onClick={() => {
                        if (item.quantity > 1) {
                          updateQuantity({ id: item.id, data: { quantity: item.quantity - 1 } });
                        } else {
                          removeItem({ id: item.id });
                        }
                      }}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-none"
                      onClick={() => updateQuantity({ id: item.id, data: { quantity: item.quantity + 1 } })}
                      disabled={item.quantity >= item.stock}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    onClick={() => removeItem({ id: item.id })}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          
          <div className="flex justify-end">
            <Button variant="outline" onClick={() => clearCart()} className="text-muted-foreground">
              Clear Cart
            </Button>
          </div>
        </div>

        <div className="lg:col-span-1">
          <Card className="sticky top-24">
            <CardContent className="p-6">
              <h2 className="text-xl font-bold mb-4">Order Summary</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Items ({cart.itemCount})</span>
                  <span>{formatCurrency(cart.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Shipping</span>
                  <span className="text-primary font-medium">Free</span>
                </div>
              </div>
              <Separator className="my-4" />
              <div className="flex justify-between font-bold text-lg mb-6">
                <span>Total</span>
                <span>{formatCurrency(cart.subtotal)}</span>
              </div>
              <Button className="w-full h-12 text-base font-bold shadow-lg" onClick={() => setLocation("/checkout")}>
                Proceed to Checkout
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
