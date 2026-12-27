import { IMedicine } from "../../common/interfaces";
import { NotFoundException } from "../../common/exceptions";
import { MedicineRepository } from "../../DB/repository/medicine.repository";
import { CreateMedicineDTO, ListMedicinesQueryDTO, UpdateMedicineDTO } from "./medicine.dto";
import { IPagination } from "./medicine.entity";
import { QueryFilter } from "mongoose";
import { escapeRegex } from "../../common/utils";
import { DEFAULT_PACKAGING_UNIT, normalizePackagingUnit } from "../../common/utils/packaging";

class MedicineService {
    private readonly medicineRepository: MedicineRepository;
    constructor() {
        this.medicineRepository = new MedicineRepository();
    }

    async create(data: CreateMedicineDTO): Promise<IMedicine> {
        return await this.medicineRepository.createOne({
            data: {
                ...data,
                packagingUnit: data.packagingUnit === undefined ? DEFAULT_PACKAGING_UNIT : normalizePackagingUnit(data.packagingUnit),
            },
        });
    }

    async list(query: ListMedicinesQueryDTO): Promise<{ data: IMedicine[], pagination: IPagination; }> {
        const { search, page = 1, limit = 20 } = query;

        const filter: QueryFilter<IMedicine> = { isActive: true };
        if (search) {
            // Search by medicine name or barcode, whichever the cashier typed / scanned.
            filter.$or = [
                { name: { $regex: escapeRegex(search), $options: "i" } },
                { barcode: { $regex: escapeRegex(search), $options: "i" } },
            ];
        }

        const [data, total] = await Promise.all([
            // Lowest quantity first, so the pharmacist immediately sees what needs restocking.
            this.medicineRepository.find({ filter, options: { page, limit, sort: { quantity: 1 } } }),
            this.medicineRepository.count({ filter }),
        ]);

        return {
            data,
            pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        };
    }

    async getById(id: string): Promise<IMedicine> {
        const medicine = await this.medicineRepository.findById({ id });
        if (!medicine) {
            throw new NotFoundException("Medicine not found");
        }
        return medicine;
    }

    async getByBarcode(barcode: string): Promise<IMedicine> {
        const medicine = await this.medicineRepository.findOne({
            filter: { barcode, isActive: true }
        });
        if (!medicine) {
            throw new NotFoundException("Medicine not found");
        }
        return medicine;
    }

    async update(id: string, data: UpdateMedicineDTO): Promise<IMedicine> {
        const updateData = { ...data };
        if (Object.prototype.hasOwnProperty.call(data, "packagingUnit")) {
            updateData.packagingUnit = data.packagingUnit === undefined || data.packagingUnit === null
                ? DEFAULT_PACKAGING_UNIT
                : normalizePackagingUnit(data.packagingUnit);
        }

        const medicine = await this.medicineRepository.findByIdAndUpdate({ id, data: updateData });
        if (!medicine) {
            throw new NotFoundException("Medicine not found");
        }
        return medicine;
    }

    async delete(id: string): Promise<IMedicine> {
        const medicine = await this.medicineRepository.findByIdAndUpdate({
            id,
            data: { isActive: false }
        });
        if (!medicine) {
            throw new NotFoundException("Medicine not found");
        }
        return medicine;
    }
}

export default new MedicineService();
