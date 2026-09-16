export interface IUser {
    firstName: string;
    lastName: string;
    username?: string;

    email: string;
    password: string;
    confirmEmail?: Date;
    changeCredentialsTime?: Date;

    createdAt: Date;
    updatedAt: Date;
}
