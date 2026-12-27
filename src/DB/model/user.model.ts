import { model, models, Schema } from "mongoose";
import { IUser } from "../../common/interfaces";
import { RoleEnum } from "../../common/enum";


const userSchema = new Schema<IUser>({
    firstName: { type: String, required: [true, "First name is required"], minLength: 2, maxLength: 25 },
    lastName: { type: String, required: [true, "Last name is required"], minLength: 2, maxLength: 25 },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: RoleEnum, default: RoleEnum.Cashier },
    isActive: { type: Boolean, default: true },
    changeCredentialsTime: { type: Date, required: false },
    confirmEmail: { type: Date, required: false },

}, {
    timestamps: true,
    strict: true,
    strictQuery: true,
    collection: "Users",
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
});

userSchema.virtual("username").get(function (this: IUser) {
    return `${this.firstName} ${this.lastName}`;
}).set(function (this: IUser, value: string) {
    const [firstName, lastName] = value.split(" ");
    this.firstName = firstName as string;
    this.lastName = lastName as string;
});

export const UserModel = models.User || model<IUser>("User", userSchema);
