import { Types } from "mongoose";
import { ISale, ISaleItem } from "../../common/interfaces";
import { MedicineRepository } from "../../DB/repository/medicine.repository";
import { NeededMedicineRepository } from "../../DB/repository/neededMedicine.repository";
import { ServiceRepository } from "../../DB/repository/service.repository";

export interface ItemCatalogEntry {
    name: string;
    stripsPerBox?: number;
    packagingUnit?: string;
}

export interface ItemDisplayLookup {
    medicine: Map<string, ItemCatalogEntry>;
    neededMedicine: Map<string, ItemCatalogEntry>;
    service: Map<string, ItemCatalogEntry>;
}

function uniqueIds(items: ISaleItem[], source: ISaleItem["itemSource"]): Types.ObjectId[] {
    const seen = new Set<string>();
    const ids: Types.ObjectId[] = [];
    for (const item of items) {
        if (item.itemSource !== source) {
            continue;
        }
        const key = item.medicineId.toString();
        if (seen.has(key)) {
            continue;
        }
        seen.add(key);
        ids.push(item.medicineId);
    }
    return ids;
}

function toCatalogMap(docs: Array<{ _id?: Types.ObjectId; name: string; stripsPerBox?: number; packagingUnit?: string; }>): Map<string, ItemCatalogEntry> {
    const map = new Map<string, ItemCatalogEntry>();
    for (const doc of docs) {
        if (!doc._id) {
            continue;
        }
        const entry: ItemCatalogEntry = { name: doc.name };
        if (doc.stripsPerBox !== undefined) {
            entry.stripsPerBox = doc.stripsPerBox;
        }
        if (doc.packagingUnit !== undefined) {
            entry.packagingUnit = doc.packagingUnit;
        }
        map.set(doc._id.toString(), entry);
    }
    return map;
}

export function saleItemGroupKey(item: ISaleItem): string {
    return `${item.itemSource}:${item.medicineId.toString()}`;
}

export function resolveItemDisplayName(item: ISaleItem, lookup: ItemDisplayLookup): string {
    const id = item.medicineId.toString();
    if (item.itemSource === "Service") {
        return lookup.service.get(id)?.name ?? item.medicineName;
    }
    if (item.itemSource === "NeededMedicine") {
        return lookup.neededMedicine.get(id)?.name ?? item.medicineName;
    }
    return lookup.medicine.get(id)?.name ?? item.medicineName;
}

export function resolveItemCatalogEntry(
    item: Pick<ISaleItem, "medicineId" | "itemSource">,
    lookup: ItemDisplayLookup,
): ItemCatalogEntry | undefined {
    const id = item.medicineId.toString();
    if (item.itemSource === "Service") {
        return lookup.service.get(id);
    }
    if (item.itemSource === "NeededMedicine") {
        return lookup.neededMedicine.get(id);
    }
    return lookup.medicine.get(id);
}

export async function buildItemDisplayLookup(
    items: ISaleItem[],
    repositories: {
        medicineRepository: MedicineRepository;
        neededMedicineRepository: NeededMedicineRepository;
        serviceRepository: ServiceRepository;
    },
): Promise<ItemDisplayLookup> {
    const medicineIds = uniqueIds(items, "Medicine");
    const neededIds = uniqueIds(items, "NeededMedicine");
    const serviceIds = uniqueIds(items, "Service");
    const projection = { name: 1, stripsPerBox: 1, packagingUnit: 1 };

    const [medicines, neededMedicines, services] = await Promise.all([
        medicineIds.length
            ? repositories.medicineRepository.find({
                filter: { _id: { $in: medicineIds } },
                projection,
                options: { lean: true },
            })
            : Promise.resolve([]),
        neededIds.length
            ? repositories.neededMedicineRepository.find({
                filter: { _id: { $in: neededIds } },
                projection,
                options: { lean: true },
            })
            : Promise.resolve([]),
        serviceIds.length
            ? repositories.serviceRepository.find({
                filter: { _id: { $in: serviceIds } },
                projection,
                options: { lean: true },
            })
            : Promise.resolve([]),
    ]);

    return {
        medicine: toCatalogMap(medicines),
        neededMedicine: toCatalogMap(neededMedicines),
        service: toCatalogMap(services),
    };
}

export function applyCurrentNamesToSaleItems(items: ISaleItem[], lookup: ItemDisplayLookup): void {
    for (const item of items) {
        item.medicineName = resolveItemDisplayName(item, lookup);
    }
}

export async function applyCurrentNamesToSales(
    sales: ISale[],
    repositories: {
        medicineRepository: MedicineRepository;
        neededMedicineRepository: NeededMedicineRepository;
        serviceRepository: ServiceRepository;
    },
): Promise<ISale[]> {
    if (sales.length === 0) {
        return sales;
    }

    const allItems = sales.flatMap((sale) => sale.items);
    const lookup = await buildItemDisplayLookup(allItems, repositories);

    for (const sale of sales) {
        applyCurrentNamesToSaleItems(sale.items, lookup);
    }

    return sales;
}

export async function applyCurrentNamesToSale(
    sale: ISale,
    repositories: {
        medicineRepository: MedicineRepository;
        neededMedicineRepository: NeededMedicineRepository;
        serviceRepository: ServiceRepository;
    },
): Promise<ISale> {
    await applyCurrentNamesToSales([sale], repositories);
    return sale;
}
