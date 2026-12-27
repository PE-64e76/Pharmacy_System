export interface INeededMedicine {
    name: string;
    price: number;
    // Same single-source-of-truth stock model as IMedicine: total strips when stripsPerBox
    // is set, plain unit/box count otherwise.
    quantity: number;
    barcode?: string;

    stripsPerBox?: number;

    // What to call the whole/sealed unit of this medicine (e.g. "زجاجة", "أنبوب", "فيال").
    // Free text, not a fixed list — falls back to "علبة" (Box) wherever it's displayed
    // or used if left empty. Does not apply to the "شريط" (strip) unit, which is fixed.
    packagingUnit?: string;

    createdAt: Date;
    updatedAt: Date;
}
