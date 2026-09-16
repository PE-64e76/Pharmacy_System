import { useRef, useState } from "react";
import { ScanLine } from "lucide-react";
import { medicineApi } from "@/api/medicine";
import { neededMedicineApi } from "@/api/neededMedicine";
import { useToast } from "@/components/ui/Toast";
import type { SaleItemSource } from "@/types";
import type { CartSourceItem } from "./cartHelpers";

interface BarcodeQuickAddProps {
  onFound: (item: CartSourceItem, source: SaleItemSource) => void;
}

/**
 * Mirrors the original cashier's auto-focused "أدخل الباركود ثم اضغط Enter" field:
 * a barcode scanner (or manual code entry) types into this box and hits Enter, which
 * adds the item straight to the cart without touching the mouse. Tries medicines first,
 * then needed medicines, matching the backend lookup order the old frontend used.
 */
export function BarcodeQuickAdd({ onFound }: BarcodeQuickAddProps) {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const handleSubmit = async () => {
    const trimmed = code.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    try {
      try {
        const { data } = await medicineApi.getByBarcode(trimmed);
        onFound(data.data, "medicine");
        setCode("");
        return;
      } catch {
        // fall through to needed medicines
      }
      const { data } = await neededMedicineApi.getByBarcode(trimmed);
      onFound(data.data, "neededMedicine");
      setCode("");
    } catch {
      showToast(`لا يوجد صنف بهذا الباركود: ${trimmed}`, "error");
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  return (
    <div className="flex items-center gap-2 rounded-xl border-2 border-dashed border-brand-200 bg-brand-50/50 px-3 py-2.5">
      <ScanLine className="h-5 w-5 shrink-0 text-brand-600" />
      <input
        ref={inputRef}
        autoFocus
        value={code}
        onChange={(e) => setCode(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") handleSubmit();
        }}
        placeholder="أدخل الباركود ثم اضغط Enter أو استخدم قارئ الباركود"
        className="h-9 flex-1 bg-transparent text-sm font-medium text-ink-900 placeholder:text-ink-400 focus:outline-none"
        disabled={loading}
      />
    </div>
  );
}
