import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Pill, ClipboardList, Stethoscope, Plus } from "lucide-react";
import { SearchInput } from "@/components/ui/SearchInput";
import { Tabs } from "@/components/ui/Tabs";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";
import { medicineApi } from "@/api/medicine";
import { neededMedicineApi } from "@/api/neededMedicine";
import { serviceApi } from "@/api/service";
import { formatCurrency, stockLabel } from "@/lib/utils";
import type { CartItem, SaleItemSource, SaleItemUnit } from "@/types";
import type { CartSourceItem } from "./cartHelpers";

interface ItemSearchPanelProps {
  cart: CartItem[];
  onSelect: (item: CartSourceItem, source: SaleItemSource, unit?: SaleItemUnit) => void;
}

const tabs: { value: SaleItemSource; label: string; icon: React.ReactNode; }[] = [
  { value: "medicine", label: "الأدوية", icon: <Pill className="h-4 w-4" /> },
  { value: "neededMedicine", label: "أدوية مطلوبة", icon: <ClipboardList className="h-4 w-4" /> },
  { value: "service", label: "الخدمات", icon: <Stethoscope className="h-4 w-4" /> },
];

export function ItemSearchPanel({ cart, onSelect }: ItemSearchPanelProps) {
  const [source, setSource] = useState<SaleItemSource>("medicine");
  const [search, setSearch] = useState("");

  const normalizedSearch = search.trim();

  const { data, isLoading } = useQuery({
    queryKey: ["pos-search", source, normalizedSearch],
    queryFn: async () => {
      if (source === "medicine") {
        const { data } = await medicineApi.list({ search: normalizedSearch || undefined, limit: 30 });
        return data.data.medicines.filter((m) => m.isActive) as CartSourceItem[];
      }
      if (source === "neededMedicine") {
        const { data } = await neededMedicineApi.list({ search: normalizedSearch || undefined, limit: 30 });
        return data.data.neededMedicines as CartSourceItem[];
      }
      const { data } = await serviceApi.list({ search: normalizedSearch || undefined, limit: 30 });
      return data.data.services
        .filter((s) => s.isActive)
        .map((s) => ({ _id: s._id, name: s.name, price: s.price, quantity: Infinity })) as CartSourceItem[];
    },
    staleTime: 15_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    enabled: true,
  });

  const items = useMemo(() => {
    const sourceItems = data || [];
    if (source === "service") return sourceItems;

    return sourceItems.map((item) => {
      const reserved = cart.reduce((sum, cartItem) => {
        if (cartItem.source !== source) return sum;
        if (cartItem.medicineId !== item._id) return sum;
        return sum + (cartItem.unit === "box"
          ? cartItem.quantity * (cartItem.stripsPerBox || 1)
          : cartItem.quantity);
      }, 0);

      // IMPORTANT: `item.quantity` must stay the medicine's TRUE total stock.
      // addItemToCart already subtracts what's currently reserved in the cart
      // when it validates a new add, so overwriting `quantity` here with a
      // pre-reduced value would subtract the same reservation twice and reject
      // additions well before the real stock limit is reached. `availableQuantity`
      // is only for what this list displays (the out-of-stock check and label).
      return {
        ...item,
        availableQuantity: Math.max(0, Number(item.quantity || 0) - reserved),
      };
    });
  }, [cart, data, source]);

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-3 p-4">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="ابحث بالاسم، الباركود، أو جزء من الاسم..."
          debounceMs={150}
        />
        <Tabs items={tabs} value={source} onChange={(v) => setSource(v as SaleItemSource)} />
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4">
        {isLoading ? (
          <div className="flex justify-center py-10">
            <Spinner />
          </div>
        ) : items.length === 0 ? (
          <div className="flex min-h-[220px] items-center justify-center px-4 py-8">
            <EmptyState
              title={normalizedSearch ? "لا توجد نتائج مطابقة" : "ابدأ بالبحث عن دواء"}
              description={
                normalizedSearch
                  ? "جرّب اسمًا آخر أو ابحث بالباركود لتظهر النتائج فورًا."
                  : "اكتب اسم الدواء أو الباركود للبحث مباشرةً في المخزون."
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => {
              const displayQuantity = source === "service"
                ? item.quantity
                : (item as CartSourceItem & { availableQuantity?: number }).availableQuantity ?? item.quantity;
              const outOfStock = source !== "service" && displayQuantity <= 0;
              const hasStripOptions = source !== "service" && !!item.stripsPerBox && item.stripsPerBox > 1;

              return (
                <div
                  key={item._id}
                  role={!hasStripOptions ? "button" : undefined}
                  tabIndex={!hasStripOptions && !outOfStock ? 0 : undefined}
                  onClick={() => {
                    if (hasStripOptions || outOfStock) return;
                    onSelect(item, source, "box");
                  }}
                  onKeyDown={(e) => {
                    if (hasStripOptions || outOfStock) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelect(item, source, "box");
                    }
                  }}
                  className={`flex flex-col gap-2 rounded-xl border border-ink-100 bg-white p-3 text-right shadow-sm transition-all hover:border-brand-300 hover:shadow-md ${
                    !hasStripOptions && !outOfStock ? "cursor-pointer" : ""
                  } ${outOfStock ? "cursor-not-allowed opacity-50" : ""}`}
                >
                  <div className="flex w-full items-start justify-between gap-2">
                    <p className="line-clamp-2 text-sm font-bold text-ink-900">{item.name}</p>
                    {!hasStripOptions && (
                      <span
                        aria-hidden="true"
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                          outOfStock ? "bg-ink-100 text-ink-300" : "bg-brand-50 text-brand-600"
                        }`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-semibold text-brand-700">{formatCurrency(item.price)}</p>
                  {source !== "service" && (
                    <p className={outOfStock ? "text-xs font-semibold text-danger-600" : "text-xs text-ink-500"}>
                      {outOfStock ? "غير متوفر بالمخزون" : stockLabel({ ...item, quantity: displayQuantity })}
                    </p>
                  )}
                  {item.barcode && <p className="text-[11px] text-ink-400">{item.barcode}</p>}

                  {hasStripOptions ? (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect(item, source, "box");
                        }}
                        className="h-10 rounded-xl border border-brand-200 bg-brand-50 px-2 text-sm font-bold text-brand-700 transition hover:bg-brand-100 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        علبة +1
                      </button>
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect(item, source, "strip");
                        }}
                        className="h-10 rounded-xl border border-ink-200 bg-white px-2 text-sm font-bold text-ink-700 transition hover:bg-ink-50 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        شريط +1
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
