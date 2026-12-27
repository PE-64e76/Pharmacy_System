import { IService } from "../../common/interfaces";
import { BaseRepository } from "./base.repository";
import { ServiceModel } from "../model";

export class ServiceRepository extends BaseRepository<IService> {

    constructor() {
        super(ServiceModel);
    }
}
