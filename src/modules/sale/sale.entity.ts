export interface IDailyReport {
    date: Date;
    totalSales: number;
    completedSales: number;
    cancelledSales: number;
    totalRevenue: number;
    totalDiscount: number;
    totalItems: number;
    averageSale: number;
    paymentSummary: {
        cash: { count: number; total: number; };
        visa: { count: number; total: number; };
    };
}

export interface IDailyMedicineSummaryItem {
    medicineId: string;
    itemSource: "Medicine" | "NeededMedicine";
    name: string;
    // Total sold, in strip units when this medicine is split (stripsPerBox set), plain
    // unit/box count otherwise — the same single-source-of-truth convention used for
    // stock (see IMedicine). Box sales and strip sales of the same medicine are combined
    // into this one number rather than kept as separate rows.
    quantitySold: number;
    stripsPerBox?: number;
    // What the whole/sealed unit is called (e.g. "زجاجة"); falls back to "علبة" when
    // displayed if this wasn't set on the underlying sale items.
    packagingUnit?: string;
    // Derived from quantitySold, only present when stripsPerBox is set: how many full
    // boxes' worth were sold, and any leftover loose strips beyond that.
    boxesSold?: number;
    remainderStripsSold?: number;
    revenue: number;
}

export interface IDailyServiceSummaryItem {
    serviceId: string;
    name: string;
    quantitySold: number;
    revenue: number;
}

// A same-day, per-medicine breakdown of everything sold, built by aggregating that day's
// completed sales — never a separately-tracked counter, so a cancelled sale (or one that
// gets cancelled later) is automatically left out with no manual adjustment needed.
export interface IDailyMedicineSummary {
    date: Date;
    medicines: IDailyMedicineSummaryItem[];
    services: IDailyServiceSummaryItem[];
}
