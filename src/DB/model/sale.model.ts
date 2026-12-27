import { model, Model, models, Schema } from "mongoose";
import { ISale, ISaleItem } from "../../common/interfaces";
import { PaymentTypeEnum, SaleStatusEnum } from "../../common/enum";

const saleItemSchema = new Schema<ISaleItem>({
    medicineId: {
        type: Schema.Types.ObjectId,
        refPath: "items.itemSource",
        required: true,
    },
    medicineName: {
        type: String,
        required: true,
    },
    barcode: {
        type: String,
    },
    itemSource: {
        type: String,
        enum: ["Medicine", "NeededMedicine", "Service"],
        default: "Medicine",
    },
    unit: {
        type: String,
        enum: ["box", "strip"],
        default: "box",
    },
    boxPrice: {
        type: Number,
        required: true,
    },
    stripsPerBox: {
        type: Number,
    },
    packagingUnit: {
        type: String,
        default: "علبة",
    },
    quantity: {
        type: Number,
        required: true,
        min: [1, "Quantity must be at least 1"],
    },
    price: {
        type: Number,
        required: true,
        min: [0, "Price must be positive"],
    },
    total: {
        type: Number,
        required: true,
    },
}, { _id: false });

const saleSchema = new Schema<ISale>({
    invoiceNumber: {
        type: String,
        unique: true,
    },
    requestId: {
        type: String,
        unique: true,
        sparse: true,
    },
    items: {
        type: [saleItemSchema],
        required: true,
        validate: {
            validator: (items: ISaleItem[]) => items && items.length > 0,
            message: "Invoice must have at least one item",
        },
    },
    subtotal: {
        type: Number,
        required: true,
        min: [0, "Subtotal must be positive"],
    },
    discount: {
        type: Number,
        default: 0,
        min: [0, "Discount must be positive"],
    },
    total: {
        type: Number,
        required: true,
        min: [0, "Total must be positive"],
    },
    cashierId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    paymentType: {
        type: String,
        enum: PaymentTypeEnum,
        default: PaymentTypeEnum.Cash,
        required: true,
    },
    status: {
        type: String,
        enum: SaleStatusEnum,
        default: SaleStatusEnum.Completed,
    },
    notes: {
        type: String,
        default: "",
    },
    cancelledBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
    },
    cancelledAt: {
        type: Date,
    },
}, {
    timestamps: true,
    strict: true,
    strictQuery: true,
    collection: "Sales",
});

interface ICounter { _id: string; seq: number; }
const CounterModel: Model<ICounter> = models.Counter || model<ICounter>("Counter", new Schema<ICounter>({
    _id: String,
    seq: Number,
}, { collection: "Counters" }));

// Generate a unique invoice number before saving: INV-YYYYMMDD-XXXX
saleSchema.pre("save", async function (this) {
    if (!this.isNew || this.invoiceNumber) {
        return;
    }

    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    const dateStr = `${year}${month}${day}`;

    const counterId = `INV-${dateStr}`;
    if (!await CounterModel.exists({ _id: counterId })) {
        // First sale of the day: continue after any invoice saved before this counter existed.
        const lastInvoice = await SaleModel
            .findOne({ invoiceNumber: new RegExp(`^${counterId}`) })
            .sort({ invoiceNumber: -1 });
        await CounterModel.updateOne(
            { _id: counterId },
            { $setOnInsert: { seq: lastInvoice ? parseInt(lastInvoice.invoiceNumber.split("-")[2] as string, 10) : 0 } },
            { upsert: true },
        );
    }
    // $inc is atomic, so two sales saved at the same instant never get the same number.
    const { seq: sequence } = await CounterModel.findByIdAndUpdate(counterId, { $inc: { seq: 1 } }, { returnDocument: "after" }).orFail();

    this.invoiceNumber = `INV-${dateStr}-${String(sequence).padStart(4, "0")}`;
});

saleSchema.index({ createdAt: -1 });
saleSchema.index({ status: 1 });
saleSchema.index({ cashierId: 1 });

export const SaleModel: Model<ISale> = models.Sale || model<ISale>("Sale", saleSchema);
