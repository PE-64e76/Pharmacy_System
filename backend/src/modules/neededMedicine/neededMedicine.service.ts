import { INeededMedicine } from "../../common/interfaces";
import { NotFoundException } from "../../common/exceptions";
import { NeededMedicineRepository } from "../../DB/repository/neededMedicine.repository";
import { CreateNeededMedicineDTO, ListNeededMedicinesQueryDTO, UpdateNeededMedicineDTO } from "./neededMedicine.dto";
import { IPagination } from "../medicine/medicine.entity";
import { QueryFilter } from "mongoose";
import { escapeRegex } from "../../common/utils";
import { DEFAULT_PACKAGING_UNIT, normalizePackagingUnit } from "../../common/utils/packaging";

class NeededMedicineService {
    private readonly neededMedicineRepository: NeededMedicineRepository;
    constructor() {
        this.neededMedicineRepository = new NeededMedicineRepository();
    }

    async create(data: CreateNeededMedicineDTO): Promise<INeededMedicine> {
        return await this.neededMedicineRepository.createOne({
            data: {
                ...data,
                packagingUnit: data.packagingUnit === undefined ? DEFAULT_PACKAGING_UNIT : normalizePackagingUnit(data.packagingUnit),
            },
        });
    }

    async list(query: ListNeededMedicinesQueryDTO): Promise<{ data: INeededMedicine[], pagination: IPagination; }> {
        const { search, page = 1, limit = 20 } = query;

        const filter: QueryFilter<INeededMedicine> = {};
        if (search) {
            // Search by medicine name or barcode, whichever the cashier typed / scanned.
            filter.$or = [
                { name: { $regex: escapeRegex(search), $options: "i" } },
                { barcode: { $regex: escapeRegex(search), $options: "i" } },
            ];
        }

        const [data, total] = await Promise.all([
            this.neededMedicineRepository.find({ filter, options: { page, limit, sort: { createdAt: -1 } } }),
            this.neededMedicineRepository.count({ filter }),
        ]);

        return {
            data,
            pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        };
    }

    async getById(id: string): Promise<INeededMedicine> {
        const neededMedicine = await this.neededMedicineRepository.findById({ id });
        if (!neededMedicine) {
            throw new NotFoundException("Needed medicine not found");
        }
        return neededMedicine;
    }

    async getByBarcode(barcode: string): Promise<INeededMedicine> {
        const neededMedicine = await this.neededMedicineRepository.findOne({
            filter: { barcode }
        });
        if (!neededMedicine) {
            throw new NotFoundException("Needed medicine not found");
        }
        return neededMedicine;
    }

    async update(id: string, data: UpdateNeededMedicineDTO): Promise<INeededMedicine> {
        const updateData = { ...data };
        if (Object.prototype.hasOwnProperty.call(data, "packagingUnit")) {
            updateData.packagingUnit = data.packagingUnit === undefined || data.packagingUnit === null
                ? DEFAULT_PACKAGING_UNIT
                : normalizePackagingUnit(data.packagingUnit);
        }

        const neededMedicine = await this.neededMedicineRepository.findByIdAndUpdate({ id, data: updateData });
        if (!neededMedicine) {
            throw new NotFoundException("Needed medicine not found");
        }
        return neededMedicine;
    }

    // A needed medicine is a one-off request: once it is no longer wanted (or once it has
    // been fully collected by the customer), it should disappear rather than stay archived,
    // so this is a hard delete instead of the soft isActive delete used by Medicine.
    async delete(id: string): Promise<INeededMedicine> {
        const neededMedicine = await this.neededMedicineRepository.findByIdAndDelete({ id });
        if (!neededMedicine) {
            throw new NotFoundException("Needed medicine not found");
        }
        return neededMedicine;
    }
}

export default new NeededMedicineService();
