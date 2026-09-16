export interface IService {
    // A fixed-price service the pharmacy performs (weighing, InBody, blood sugar test,
    // nebulizer session, ...). No stock/quantity, no barcode, no strips — it's always
    // available and only the price is ever edited.
    name: string;
    price: number;
    isActive: boolean;

    createdAt: Date;
    updatedAt: Date;
}
