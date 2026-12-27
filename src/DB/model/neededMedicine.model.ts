import { model, Model, models, Schema } from "mongoose";
import { INeededMedicine } from "../../common/interfaces";

const neededMedicineSchema = new Schema<INeededMedicine>({
    name: {
        type: String,
        required: [true, "Medicine name is required"],
        trim: true,
        minLength: [2, "Medicine name must be at least 2 characters"],
    },
    price: {
        type: Number,
        required: [true, "Price is required"],
        min: [0, "Price must be positive"],
    },
    // Total strips in stock when stripsPerBox is set, plain unit/box count otherwise.
    // See INeededMedicine for the full explanation.
    quantity: {
        type: Number,
        required: [true, "Quantity is required"],
        min: [0, "Quantity must be zero or more"],
        default: 0,
    },
    barcode: {
        type: String,
        trim: true,
    },
    stripsPerBox: {
        type: Number,
        min: [1, "Strips per box must be at least 1"],
    },
    packagingUnit: {
        type: String,
        trim: true,
        default: "علبة",
        maxLength: [30, "Packaging unit must be under 30 characters"],
    },
}, {
    timestamps: true,
    strict: true,
    strictQuery: true,
    collection: "NeededMedicines",
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
});

// Barcode is optional (many medicines don't have one), but when present it must be unique.
// A sparse index skips documents where the field is missing, so multiple entries
// without a barcode can coexist.
neededMedicineSchema.index({ barcode: 1 }, { unique: true, sparse: true });
neededMedicineSchema.index({ name: "text" });

// Price of a single strip, always derived from the box price so it can never go stale.
// Rounded to a whole number (no decimals): standard rounding, e.g. 100/3 = 33.33 -> 33.
neededMedicineSchema.virtual("pricePerStrip").get(function (this: INeededMedicine) {
    if (!this.stripsPerBox) { return undefined; }
    return Math.round(this.price / this.stripsPerBox);
});

// How `quantity` (total strips) breaks down into full sealed boxes + remaining loose strips.
neededMedicineSchema.virtual("boxCount").get(function (this: INeededMedicine) {
    if (!this.stripsPerBox) { return undefined; }
    return Math.floor(this.quantity / this.stripsPerBox);
});
neededMedicineSchema.virtual("remainderStrips").get(function (this: INeededMedicine) {
    if (!this.stripsPerBox) { return undefined; }
    return this.quantity % this.stripsPerBox;
});

export const NeededMedicineModel: Model<INeededMedicine> = models.NeededMedicine || model<INeededMedicine>("NeededMedicine", neededMedicineSchema);
