import { INeededMedicine } from "../../common/interfaces";
import { BaseRepository } from "./base.repository";
import { NeededMedicineModel } from "../model";

export class NeededMedicineRepository extends BaseRepository<INeededMedicine> {

    constructor() {
        super(NeededMedicineModel);
    }
}
