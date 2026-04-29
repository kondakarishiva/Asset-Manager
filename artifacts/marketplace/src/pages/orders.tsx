import { useListMyOrders } from "@workspace/api-client-react";
import { useAuth } from "@workspace/replit-auth-web";
import { Link } from "wouter";
import { formatCurrency } from "@/lib/format";
import { format } from "date-fns";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Package, ExternalLink } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Orders() {
  const { isAuthenticated, login } = useAuth();
  
  const { data: orders, isLoading } = useListMyOrders({
    query: { enabled: isAuthenticated }
  });

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
    confirmed: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
    shipped: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
    delivered: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
    cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  };

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-16">
        <EmptyState 
          title="Track your orders"
          description="Log in to view your order history and track shipments."
          icon={<Package className="h-10 w-10 text-muted-foreground" />}
          action={<Button onClick={() => login()}>Log in</Button>}
        />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8">My Orders</h1>
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="h-16 bg-muted/50" />
              <CardContent className="h-32 bg-muted/20" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16">
        <EmptyState 
          title="No orders yet"
          description="Looks like you haven't placed any orders yet."
          icon={<Package className="h-10 w-10 text-muted-foreground" />}
          action={
            <Button asChild>
              <Link href="/products">Start Shopping</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">My Orders</h1>
      <div className="space-y-6">
        {orders.map((order) => (
          <Card key={order.id}>
            <CardHeader className="bg-muted/30 border-b flex flex-row items-center justify-between py-4">
              <div>
                <p className="text-sm text-muted-foreground">Order Placed</p>
                <p className="font-medium">{format(new Date(order.createdAt), "MMM d, yyyy")}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Total Amount</p>
                <p className="font-bold">{formatCurrency(order.totalAmount)}</p>
              </div>
              <div className="hidden sm:block">
                <p className="text-sm text-muted-foreground">Order ID</p>
                <p className="font-mono text-sm">{order.id.slice(0, 8)}...</p>
              </div>
              <div>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/orders/${order.id}`}>
                    View Details
                    <ExternalLink className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-6">
                <Badge className={`${statusColors[order.status]} hover:${statusColors[order.status]} uppercase font-bold tracking-wider`}>
                  {order.status}
                </Badge>
              </div>
              <div className="space-y-4">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center gap-4">
                    <div className="h-16 w-16 bg-muted/20 border rounded flex items-center justify-center p-1 shrink-0">
                      <img src={item.productImageUrl} alt={item.productTitle} className="max-w-full max-h-full object-contain" />
                    </div>
                    <div className="flex-1">
                      <Link href={`/products/${item.productId}`} className="font-medium hover:text-primary transition-colors">
                        {item.productTitle}
                      </Link>
                      <p className="text-sm text-muted-foreground">Qty: {item.quantity} × {formatCurrency(item.price)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
