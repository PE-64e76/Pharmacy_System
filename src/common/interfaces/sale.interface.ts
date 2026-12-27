import { Types } from "mongoose";
import { PaymentTypeEnum, SaleStatusEnum } from "../enum";

export interface ISaleItem {
    medicineId: Types.ObjectId;
    medicineName: string;
    barcode?: string;
    quantity: number;
    price: number;
    total: number;
    // Which collection this item was sold from: a normal stocked medicine, or a
    // one-off "needed medicine" that a doctor ordered in for a customer.
    itemSource: "Medicine" | "NeededMedicine" | "Service";
    // Whether `quantity` here counts full boxes or individual strips.
    unit: "box" | "strip";
    // Snapshot of the medicine's box price and strip count at sale time. Kept so a
    // cancelled sale can be restored (or, for a needed medicine, fully recreated)
    // accurately even if the medicine's price changed or the record was deleted since.
    boxPrice: number;
    stripsPerBox?: number;
    // What the whole/sealed unit was called at sale time (e.g. "زجاجة"), so an invoice
    // keeps showing the right word even if the medicine's packaging label changes later.
    // Falls back to "علبة" wherever displayed if this wasn't set.
    packagingUnit?: string;
}

export interface ISale {
    invoiceNumber: string;
    // Chosen by the client per checkout, so resending it after a lost connection cannot sell twice.
    requestId?: string;
    items: ISaleItem[];
    subtotal: number;
    discount: number;
    total: number;
    cashierId: Types.ObjectId;
    paymentType: PaymentTypeEnum;
    status: SaleStatusEnum;
    notes?: string;
    cancelledBy?: Types.ObjectId;
    cancelledAt?: Date;

    createdAt: Date;
    updatedAt: Date;
}
