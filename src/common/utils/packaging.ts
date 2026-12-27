// Shared "packaging unit" handling for medicines and needed-medicines: a free-text
// label for the whole/sealed unit (e.g. "زجاجة", "أنبوب") that falls back to "علبة" (Box)
// wherever it is unset or blank. Kept in one place since both modules (and their DTO
// validation) need the exact same fallback behavior.
export const DEFAULT_PACKAGING_UNIT = "علبة";

export function normalizePackagingUnit(value?: string | null): string {
    if (value === undefined || value === null) {
        return DEFAULT_PACKAGING_UNIT;
    }
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : DEFAULT_PACKAGING_UNIT;
}

// zod `preprocess` variant: only strings get trimmed/defaulted, everything else
// (including `undefined`, which the individual schemas handle themselves) passes through
// untouched so the surrounding zod validators still produce their normal error messages.
export function normalizePackagingUnitInput(value: unknown): unknown {
    if (value === null || value === undefined) {
        return value;
    }
    if (typeof value !== "string") {
        return value;
    }
    const trimmed = value.trim();
    return trimmed === "" ? DEFAULT_PACKAGING_UNIT : trimmed;
}
