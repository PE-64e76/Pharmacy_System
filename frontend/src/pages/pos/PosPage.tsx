import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";
import { SaleDetailModal } from "@/components/shared/SaleDetailModal";
import { ItemSearchPanel } from "./ItemSearchPanel";
import { BarcodeQuickAdd } from "./BarcodeQuickAdd";
import { CartPanel } from "./CartPanel";
import {
  addItemToCart,
  updateCartItemQuantity,
  removeCartItem,
  cartSubtotal,
  type CartSourceItem,
} from "./cartHelpers";
import { saleApi } from "@/api/sale";
import { extractErrorMessage } from "@/api/client";
import { invalidateCatalogDependents } from "@/lib/invalidateCatalogDependents";
import type { CartItem, PaymentType, SaleItemSource, SaleItemUnit } from "@/types";

export function PosPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState("");
  const [paymentType, setPaymentType] = useState<PaymentType>("cash");
  const [completedSaleId, setCompletedSaleId] = useState<string | null>(null);

  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const subtotal = cartSubtotal(cart);
  const total = Math.max(0, subtotal - discount);

  const handleSelectItem = (item: CartSourceItem, source: SaleItemSource, unit?: SaleItemUnit) => {
    setCart((current) => {
      const result = addItemToCart(current, item, source, unit ?? "box");
      if (!result.ok) {
        showToast(
          source !== "service" && !!item.stripsPerBox && item.stripsPerBox > 1
            ? `لا يمكن إضافة ${unit === "strip" ? "شريط" : "علبة"} إضافية لأن المخزون المتاح محدود.`
            : "الكمية المطلوبة تتجاوز المخزون المتاح، جرّب كمية أصغر.",
          "error"
        );
        return current;
      }
      return result.cart;
    });
  };

  const handleQuantityChange = (index: number, quantity: number) => {
    setCart((current) => {
      const result = updateCartItemQuantity(current, index, quantity);
      if (!result.ok) {
        showToast("الكمية المطلوبة تتجاوز المخزون المتاح، الرجاء مراجعة الكمية الحالية.", "error");
        return current;
      }
      return result.cart;
    });
  };

  const handleRemove = (index: number) => {
    setCart((current) => removeCartItem(current, index));
  };

  const checkoutMutation = useMutation({
    mutationFn: () =>
      saleApi.create({
        items: cart.map((item) => ({
          medicineId: item.medicineId,
          quantity: item.quantity,
          source: item.source,
          unit: item.unit,
        })),
        // Always send an explicit number (never omit the field): the backend now applies its
        // own default correctly, but sending 0 explicitly is cheap and removes any doubt.
        discount: discount || 0,
        paymentType,
        notes: notes || undefined,
      }),
    onSuccess: ({ data }) => {
      showToast(`تم إتمام البيع بنجاح — فاتورة ${data.data.invoiceNumber}`);
      setCompletedSaleId(data.data._id);
      setCart([]);
      setDiscount(0);
      setNotes("");
      setPaymentType("cash");
      queryClient.invalidateQueries({ queryKey: ["medicines"] });
      queryClient.invalidateQueries({ queryKey: ["needed-medicines"] });
      queryClient.invalidateQueries({ queryKey: ["pos-search"] });
      // Covers sales, sale, daily-report, and daily-medicine-summary -- everything that
      // reads sale data, so Reports reflects this sale without a manual refresh too.
      invalidateCatalogDependents(queryClient);
    },
    onError: (err) => showToast(extractErrorMessage(err), "error"),
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-ink-900">الكاشير</h1>
        <p className="text-sm text-ink-500">إجراء عملية بيع جديدة بسرعة وسهولة</p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_380px]">
        <Card className="flex min-h-[60vh] flex-col overflow-hidden lg:h-[calc(100vh-11rem)]">
          <div className="p-4 pb-0">
            <BarcodeQuickAdd onFound={handleSelectItem} />
          </div>
          <div className="min-h-0 flex-1">
            <ItemSearchPanel cart={cart} onSelect={handleSelectItem} />
          </div>
        </Card>

        <Card className="overflow-hidden lg:h-[calc(100vh-11rem)]">
          <CartPanel
            cart={cart}
            onQuantityChange={handleQuantityChange}
            onRemove={handleRemove}
            discount={discount}
            onDiscountChange={setDiscount}
            notes={notes}
            onNotesChange={setNotes}
            paymentType={paymentType}
            onPaymentTypeChange={setPaymentType}
            subtotal={subtotal}
            total={total}
            onCheckout={() => checkoutMutation.mutate()}
            checkingOut={checkoutMutation.isPending}
          />
        </Card>
      </div>

      <SaleDetailModal
        saleId={completedSaleId}
        onClose={() => setCompletedSaleId(null)}
        allowCancel={false}
      />
    </div>
  );
}
