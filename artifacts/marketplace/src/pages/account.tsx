import { useAuth } from "@workspace/replit-auth-web";
import { useGetMyProfile, usePromoteSelfToAdmin, useListMyOrders, getGetMyProfileQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ShieldCheck, User, Package, ChevronRight, Settings } from "lucide-react";
import { format } from "date-fns";
import { formatCurrency } from "@/lib/format";

export default function Account() {
  const { isAuthenticated, login, logout } = useAuth();
  const queryClient = useQueryClient();

  const { data: profile, isLoading: isProfileLoading } = useGetMyProfile({
    query: { enabled: isAuthenticated }
  });

  const { data: orders, isLoading: isOrdersLoading } = useListMyOrders({
    query: { enabled: isAuthenticated }
  });

  const { mutate: promoteToAdmin, isPending: isPromoting } = usePromoteSelfToAdmin({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetMyProfileQueryKey() });
      }
    }
  });

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-16">
        <EmptyState 
          title="Account access"
          description="Log in to view your profile, track orders, and manage your account."
          icon={<User className="h-10 w-10 text-muted-foreground" />}
          action={<Button onClick={() => login()}>Log in</Button>}
        />
      </div>
    );
  }

  if (isProfileLoading || isOrdersLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-8">
          <div className="flex items-center gap-6 mb-8">
            <div className="h-24 w-24 rounded-full bg-muted/50" />
            <div className="space-y-4">
              <div className="h-8 w-48 bg-muted/50 rounded" />
              <div className="h-4 w-32 bg-muted/50 rounded" />
            </div>
          </div>
          <div className="h-64 bg-muted/20 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!profile) return null;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row gap-8">
        {/* Profile Sidebar */}
        <div className="md:w-80 shrink-0 space-y-6">
          <Card>
            <CardContent className="p-6 flex flex-col items-center text-center">
              <Avatar className="h-24 w-24 mb-4 border-4 border-background shadow-lg">
                <AvatarImage src={profile.profileImageUrl || undefined} />
                <AvatarFallback className="text-2xl bg-primary/10 text-primary">
                  {profile.firstName?.charAt(0) || profile.email?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <h2 className="text-xl font-bold">
                {profile.firstName} {profile.lastName}
              </h2>
              <p className="text-muted-foreground mb-4">{profile.email}</p>
              
              {profile.isAdmin && (
                <div className="flex items-center gap-1.5 text-sm font-semibold text-primary bg-primary/10 px-3 py-1 rounded-full mb-4">
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </div>
              )}

              <Button variant="outline" className="w-full" onClick={() => logout()}>
                Log Out
              </Button>
            </CardContent>
          </Card>

          {profile.hasAnyAdmin === false && !profile.isAdmin && (
            <Card className="border-secondary/50 bg-secondary/5">
              <CardContent className="p-6">
                <div className="flex items-center gap-2 mb-2 text-secondary-foreground font-bold">
                  <Settings className="h-5 w-5" />
                  First User Setup
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  No admins exist in the system yet. Click below to become the first admin.
                </p>
                <Button 
                  onClick={() => promoteToAdmin()} 
                  disabled={isPromoting}
                  className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/90"
                >
                  Become Admin
                </Button>
              </CardContent>
            </Card>
          )}

          {profile.isAdmin && (
            <Card>
              <CardContent className="p-0">
                <Link href="/admin" className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-3 font-medium">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                    Admin Dashboard
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </Link>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Main Content */}
        <div className="flex-1 space-y-8">
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold tracking-tight">Recent Orders</h2>
              {orders && orders.length > 0 && (
                <Button variant="ghost" asChild>
                  <Link href="/orders">View all</Link>
                </Button>
              )}
            </div>

            {orders && orders.length > 0 ? (
              <div className="space-y-4">
                {orders.slice(0, 3).map((order) => (
                  <Card key={order.id}>
                    <CardContent className="p-0">
                      <Link href={`/orders/${order.id}`} className="flex flex-col sm:flex-row sm:items-center p-4 hover:bg-muted/30 transition-colors group gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-1">
                            <span className="font-semibold text-foreground group-hover:text-primary transition-colors">
                              Order #{order.id.slice(0, 8)}
                            </span>
                            <span className="text-xs uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-muted">
                              {order.status}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {format(new Date(order.createdAt), "MMM d, yyyy")} • {order.items.length} item{order.items.length !== 1 ? 's' : ''}
                          </p>
                        </div>
                        <div className="flex items-center justify-between sm:justify-end gap-6 sm:w-48">
                          <span className="font-bold">{formatCurrency(order.totalAmount)}</span>
                          <ChevronRight className="h-5 w-5 text-muted-foreground hidden sm:block" />
                        </div>
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="bg-muted/20 border-dashed">
                <CardContent className="p-8 text-center">
                  <Package className="h-10 w-10 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-4">You haven't placed any orders yet.</p>
                  <Button asChild>
                    <Link href="/products">Start Shopping</Link>
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
