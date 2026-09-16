import { Minus, Plus, Trash2, ShoppingCart, Banknote, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatCurrency, packagingLabel, stockLabel } from "@/lib/utils";
import { cartLineMax, calculateBoxBundleTotal } from "./cartHelpers";
import type { CartItem, PaymentType } from "@/types";

interface CartPanelProps {
  cart: CartItem[];
  onQuantityChange: (index: number, quantity: number) => void;
  onRemove: (index: number) => void;
  discount: number;
  onDiscountChange: (value: number) => void;
  notes: string;
  onNotesChange: (value: string) => void;
  paymentType: PaymentType;
  onPaymentTypeChange: (value: PaymentType) => void;
  subtotal: number;
  total: number;
  onCheckout: () => void;
  checkingOut: boolean;
}

function formatReadableQuantity(item: CartItem): string {
  if (item.source === "service") {
    return `${item.quantity} خدمة`;
  }

  return stockLabel(item);
}

export function CartPanel({
  cart,
  onQuantityChange,
  onRemove,
  discount,
  onDiscountChange,
  notes,
  onNotesChange,
  paymentType,
  onPaymentTypeChange,
  subtotal,
  total,
  onCheckout,
  checkingOut,
}: CartPanelProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-ink-100 px-4 py-3.5">
        <h2 className="flex items-center gap-2 font-bold text-ink-900">
          <ShoppingCart className="h-4 w-4" />
          سلة البيع
        </h2>
        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">
          {cart.length} صنف
        </span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {cart.length === 0 ? (
          <EmptyState icon={ShoppingCart} title="السلة فارغة" description="اختر صنفًا من القائمة لإضافته" />
        ) : (
          <ul className="divide-y divide-ink-100">
            {cart.map((item, index) => {
              const max = cartLineMax(cart, index);
              const hasStrips = item.source !== "service" && !!item.stripsPerBox && item.stripsPerBox > 1;
              const displayQuantity = formatReadableQuantity(item);

              return (
                <li key={`${item.medicineId}-${item.source}-${item.unit}`} className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink-900">{item.name}</p>
                      <p className="mt-1 text-xs text-ink-500">
                        {formatCurrency(item.price)} / {item.source === "service" ? "خدمة" : item.unit === "strip" ? "شريط" : packagingLabel(item.packagingUnit)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemove(index)}
                      className="shrink-0 rounded-lg p-1.5 text-ink-400 transition hover:bg-danger-50 hover:text-danger-600"
                      aria-label={`حذف ${item.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onQuantityChange(index, Math.max(0, item.quantity - 1))}
                        className="flex h-8 w-8 items-center justify-center rounded-md border border-ink-200 bg-white text-ink-600 transition hover:bg-ink-50"
                        aria-label={`تقليل ${item.name}`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>

                      <span className="min-w-[100px] text-center text-sm font-extrabold text-ink-900">
                        {displayQuantity}
                      </span>

                      <button
                        type="button"
                        disabled={item.quantity >= max}
                        onClick={() => onQuantityChange(index, Math.min(item.stockQuantity, item.quantity + 1))}
                        className="flex h-8 w-8 items-center justify-center rounded-md border border-ink-200 bg-white text-ink-600 transition hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label={`زيادة ${item.name}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="text-left">
                      <p className="text-xs text-ink-400">الإجمالي</p>
                      <p className="text-sm font-extrabold text-ink-900">{formatCurrency(calculateBoxBundleTotal(item))}</p>
                    </div>
                  </div>

                  {hasStrips && (
                    <div className="mt-2 flex items-center justify-between rounded-lg bg-brand-50 px-2 py-1.5 text-[11px] text-brand-700">
                      <span>السعر/علبة</span>
                      <span className="font-bold">{formatCurrency(item.boxPrice ?? item.price)}</span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="space-y-3 border-t border-ink-100 p-4">
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="الخصم"
            type="number"
            min="0"
            step="0.01"
            value={discount || ""}
            onChange={(e) => onDiscountChange(Number(e.target.value) || 0)}
            placeholder="0.00"
          />
          <div>
            <p className="mb-1.5 block text-sm font-medium text-ink-700">طريقة الدفع</p>
            <SegmentedControl
              value={paymentType}
              onChange={onPaymentTypeChange}
              options={[
                { value: "cash", label: "نقدًا", icon: <Banknote className="h-4 w-4" /> },
                { value: "visa", label: "فيزا", icon: <CreditCard className="h-4 w-4" /> },
              ]}
            />
          </div>
        </div>

        <Textarea
          label="ملاحظات (اختياري)"
          rows={2}
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="أي ملاحظات على الفاتورة..."
        />

        <div className="space-y-1 border-t border-dashed border-ink-200 pt-3 text-sm">
          <div className="flex justify-between text-ink-500">
            <span>المجموع الفرعي</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>
          <div className="flex justify-between text-ink-500">
            <span>الخصم</span>
            <span>-{formatCurrency(discount)}</span>
          </div>
          <div className="flex justify-between text-lg font-extrabold text-ink-900">
            <span>الإجمالي</span>
            <span>{formatCurrency(total)}</span>
          </div>
        </div>

        <Button
          size="lg"
          className="w-full"
          disabled={cart.length === 0}
          loading={checkingOut}
          onClick={onCheckout}
        >
          إتمام البيع
        </Button>
      </div>
    </div>
  );
}
