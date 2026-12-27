import { RoleEnum } from "../enum";

export interface IUser {
    firstName: string;
    lastName: string;
    username?: string;

    email: string;
    password: string;
    role: RoleEnum;
    isActive: boolean;
    confirmEmail?: Date;
    changeCredentialsTime?: Date;

    createdAt: Date;
    updatedAt: Date;
}
