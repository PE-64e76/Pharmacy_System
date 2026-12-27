import { ISale } from "../../common/interfaces";
import { BaseRepository } from "./base.repository";
import { SaleModel } from "../model";

export class SaleRepository extends BaseRepository<ISale> {

    constructor() {
        super(SaleModel);
    }
}
