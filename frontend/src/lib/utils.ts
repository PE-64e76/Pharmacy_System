import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number): string {
  return `${value.toFixed(2)} ج.م`;
}

export function formatDateInput(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString("ar-EG", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Default packaging-unit label used across the app (form defaults, payload
 * normalization, and display fallback) — mirrors the backend's DEFAULT_PACKAGING_UNIT. */
export const DEFAULT_PACKAGING_UNIT = "علبة";

/** The packaging-unit label to display, falling back to DEFAULT_PACKAGING_UNIT when unset
 * — mirrors the backend convention used across medicine, needed-medicine, and sale-item records. */
export function packagingLabel(unit?: string): string {
  return unit && unit.trim().length > 0 ? unit : DEFAULT_PACKAGING_UNIT;
}

export function stockLabel(item: {
  quantity: number;
  stripsPerBox?: number;
  packagingUnit?: string;
}): string {
  if (item.stripsPerBox && item.stripsPerBox > 1) {
    const boxes = Math.floor(item.quantity / item.stripsPerBox);
    const remainder = item.quantity % item.stripsPerBox;
    const unit = packagingLabel(item.packagingUnit);
    if (boxes > 0 && remainder > 0) {
      return `${boxes} ${unit} + ${remainder} شريط`;
    }
    if (boxes > 0) {
      return `${boxes} ${unit}`;
    }
    return `${remainder} شريط`;
  }
  return `${item.quantity} ${packagingLabel(item.packagingUnit)}`;
}
