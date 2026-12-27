import { model, Model, models, Schema } from "mongoose";
import { IService } from "../../common/interfaces";

const serviceSchema = new Schema<IService>({
    name: {
        type: String,
        required: [true, "Service name is required"],
        trim: true,
        minLength: [2, "Service name must be at least 2 characters"],
    },
    price: {
        type: Number,
        required: [true, "Price is required"],
        min: [0, "Price must be positive"],
    },
    isActive: {
        type: Boolean,
        default: true,
    },
}, {
    timestamps: true,
    strict: true,
    strictQuery: true,
    collection: "Services",
});

serviceSchema.index({ name: "text" });

export const ServiceModel: Model<IService> = models.Service || model<IService>("Service", serviceSchema);
