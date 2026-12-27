import { IService } from "../../common/interfaces";
import { NotFoundException } from "../../common/exceptions";
import { ServiceRepository } from "../../DB/repository/service.repository";
import { CreateServiceDTO, ListServicesQueryDTO, UpdateServiceDTO } from "./service.dto";
import { IPagination } from "../medicine/medicine.entity";
import { QueryFilter } from "mongoose";
import { escapeRegex } from "../../common/utils";

class ServiceService {
    private readonly serviceRepository: ServiceRepository;
    constructor() {
        this.serviceRepository = new ServiceRepository();
    }

    async create(data: CreateServiceDTO): Promise<IService> {
        return await this.serviceRepository.createOne({ data });
    }

    async list(query: ListServicesQueryDTO): Promise<{ data: IService[], pagination: IPagination; }> {
        const { search, page = 1, limit = 20 } = query;

        const filter: QueryFilter<IService> = { isActive: true };
        if (search) {
            filter.name = { $regex: escapeRegex(search), $options: "i" };
        }

        const [data, total] = await Promise.all([
            // Read-only listing; the Service schema has no virtuals, so lean skips
            // document hydration entirely.
            this.serviceRepository.find({ filter, options: { page, limit, sort: { name: 1 }, lean: true } }),
            this.serviceRepository.count({ filter }),
        ]);

        return {
            data,
            pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        };
    }

    async getById(id: string): Promise<IService> {
        const service = await this.serviceRepository.findById({ id });
        if (!service) {
            throw new NotFoundException("Service not found");
        }
        return service;
    }

    async update(id: string, data: UpdateServiceDTO): Promise<IService> {
        const service = await this.serviceRepository.findByIdAndUpdate({ id, data });
        if (!service) {
            throw new NotFoundException("Service not found");
        }
        return service;
    }

    async delete(id: string): Promise<IService> {
        const service = await this.serviceRepository.findByIdAndUpdate({
            id,
            data: { isActive: false }
        });
        if (!service) {
            throw new NotFoundException("Service not found");
        }
        return service;
    }
}

export default new ServiceService();
