export interface IMedicine {
    name: string;
    price: number;
    // The single source of truth for stock. For a normal medicine (no stripsPerBox) this is
    // a count of units/boxes, exactly as before. For a medicine that is split into strips,
    // this is the TOTAL number of individual strips in stock (e.g. 5 boxes of 3 = 15) — the
    // box/strip breakdown shown to the user is always derived from this one number.
    quantity: number;
    barcode?: string;
    isActive: boolean;

    // Optional: lets the pharmacist sell individual strips instead of only a full box.
    stripsPerBox?: number;

    // What to call the whole/sealed unit of this medicine (e.g. "زجاجة", "أنبوب", "فيال").
    // Free text, not a fixed list — falls back to "علبة" (Box) wherever it's displayed
    // or used if left empty. Does not apply to the "شريط" (strip) unit, which is fixed.
    packagingUnit?: string;

    createdAt: Date;
    updatedAt: Date;
}
