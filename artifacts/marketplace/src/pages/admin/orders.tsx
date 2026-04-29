import { useState } from "react";
import { useAdminListOrders, useAdminUpdateOrderStatus, getAdminListOrdersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency } from "@/lib/format";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default function AdminOrders() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedOrder, setSelectedOrder] = useState<any>(null);

  const { data: orders, isLoading } = useAdminListOrders();

  const { mutate: updateStatus, isPending: isUpdating } = useAdminUpdateOrderStatus({
    mutation: {
      onSuccess: () => {
        toast({ title: "Order status updated" });
        queryClient.invalidateQueries({ queryKey: getAdminListOrdersQueryKey() });
      },
      onError: (err) => toast({ variant: "destructive", title: "Error", description: err.error })
    }
  });

  const handleStatusChange = (id: string, status: any) => {
    updateStatus({ id, data: { status } });
  };

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
    confirmed: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
    shipped: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
    delivered: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
    cancelled: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  };

  if (isLoading) return <div className="p-8 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Orders</h1>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order ID</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders?.map((order) => (
              <TableRow key={order.id}>
                <TableCell className="font-mono text-xs">{order.id.slice(0, 8)}</TableCell>
                <TableCell>{format(new Date(order.createdAt), "MMM d, yyyy")}</TableCell>
                <TableCell>
                  <div className="font-medium">{order.shippingName}</div>
                  <div className="text-xs text-muted-foreground">{order.shippingCity}</div>
                </TableCell>
                <TableCell className="font-bold">{formatCurrency(order.totalAmount)}</TableCell>
                <TableCell>
                  <Badge className={`${statusColors[order.status]} hover:${statusColors[order.status]} uppercase`}>
                    {order.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right space-x-2">
                  <Select 
                    value={order.status} 
                    onValueChange={(v) => handleStatusChange(order.id, v)}
                  >
                    <SelectTrigger className="w-[140px] inline-flex">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="confirmed">Confirmed</SelectItem>
                      <SelectItem value="shipped">Shipped</SelectItem>
                      <SelectItem value="delivered">Delivered</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedOrder(order)}>
                    Details
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {orders?.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                  No orders found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Order Details - #{selectedOrder?.id.slice(0, 8)}</DialogTitle>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-6">
               <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-semibold block mb-1">Shipping To:</span>
                    {selectedOrder.shippingName}<br/>
                    {selectedOrder.shippingAddress}<br/>
                    {selectedOrder.shippingCity}, {selectedOrder.shippingPostalCode}<br/>
                    {selectedOrder.shippingPhone}
                  </div>
                  <div>
                    <span className="font-semibold block mb-1">Summary:</span>
                    <div className="flex justify-between mb-1">
                      <span>Total:</span>
                      <span className="font-bold">{formatCurrency(selectedOrder.totalAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Status:</span>
                      <Badge className={`${statusColors[selectedOrder.status]} uppercase`}>{selectedOrder.status}</Badge>
                    </div>
                  </div>
               </div>
               
               <div>
                  <h4 className="font-semibold mb-3">Items:</h4>
                  <div className="space-y-3">
                    {selectedOrder.items.map((item: any) => (
                      <div key={item.id} className="flex items-center gap-3">
                         <div className="h-12 w-12 rounded bg-muted/20 border flex items-center justify-center p-1">
                           <img src={item.productImageUrl} alt={item.productTitle} className="max-h-full max-w-full" />
                         </div>
                         <div className="flex-1">
                           <div className="font-medium text-sm line-clamp-1">{item.productTitle}</div>
                           <div className="text-xs text-muted-foreground">Qty: {item.quantity}</div>
                         </div>
                         <div className="font-bold text-sm">
                           {formatCurrency(item.price * item.quantity)}
                         </div>
                      </div>
                    ))}
                  </div>
               </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
