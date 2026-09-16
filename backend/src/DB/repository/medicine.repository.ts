import { IMedicine } from "../../common/interfaces";
import { BaseRepository } from "./base.repository";
import { MedicineModel } from "../model";

export class MedicineRepository extends BaseRepository<IMedicine> {

    constructor() {
        super(MedicineModel);
    }
}
