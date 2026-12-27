import { QueryFilter, Types } from "mongoose";
import { BadRequestException, ConflictException, NotFoundException } from "../../common/exceptions";
import { ISale, ISaleItem } from "../../common/interfaces";
import { PaymentTypeEnum, SaleStatusEnum } from "../../common/enum";
import { MedicineRepository } from "../../DB/repository/medicine.repository";
import { NeededMedicineRepository } from "../../DB/repository/neededMedicine.repository";
import { ServiceRepository } from "../../DB/repository/service.repository";
import { escapeRegex, formatLocalDate, roundMoney, toLocalDayRange } from "../../common/utils";
import { runInTransaction } from "../../DB/transaction";
import { SaleRepository } from "../../DB/repository/sale.repository";
import { CreateSaleDTO, DailyReportQueryDTO, ListSalesQueryDTO } from "./sale.dto";
import { IPagination } from "../medicine/medicine.entity";
import { IDailyMedicineSummary, IDailyMedicineSummaryItem, IDailyReport, IDailyServiceSummaryItem } from "./sale.entity";
import {
    applyCurrentNamesToSale,
    applyCurrentNamesToSales,
    buildItemDisplayLookup,
    resolveItemCatalogEntry,
    resolveItemDisplayName,
    saleItemGroupKey,
} from "./saleItemName.resolver";

// A medicine's `quantity` is always stored in strips when stripsPerBox is set (see
// IMedicine), so selling/restoring either a box or a strip is just a stock delta in that
// same unit — no separate "open a box" bookkeeping is needed.
function quantityToStrips(quantity: number, unit: "box" | "strip", stripsPerBox?: number): number {
    if (!stripsPerBox || stripsPerBox <= 1 || quantity <= 0) {
        return quantity;
    }

    return unit === "box" ? quantity * stripsPerBox : quantity;
}

function stockDelta(unit: "box" | "strip", count: number, stripsPerBox?: number): number {
    return quantityToStrips(count, unit, stripsPerBox);
}

function lineTotalForSaleItem(quantity: number, unit: "box" | "strip", boxPrice: number, stripsPerBox?: number): number {
    if (!stripsPerBox || stripsPerBox <= 1 || unit === "box") {
        return quantity * boxPrice;
    }

    const fullBoxes = Math.floor(quantity / stripsPerBox);
    const remainderStrips = quantity % stripsPerBox;
    const stripPrice = Math.round(boxPrice / stripsPerBox);

    return fullBoxes * boxPrice + remainderStrips * stripPrice;
}

class SaleService {
    private readonly saleRepository: SaleRepository;
    private readonly medicineRepository: MedicineRepository;
    private readonly neededMedicineRepository: NeededMedicineRepository;
    private readonly serviceRepository: ServiceRepository;
    constructor() {
        this.saleRepository = new SaleRepository();
        this.medicineRepository = new MedicineRepository();
        this.neededMedicineRepository = new NeededMedicineRepository();
        this.serviceRepository = new ServiceRepository();
    }

    private async returnStock(items: ISaleItem[]): Promise<void> {
        for (const item of items) {
            if (item.itemSource === "Service") {
                continue; // nothing to restore
            }

            const data = { $inc: { quantity: stockDelta(item.unit, item.quantity, item.stripsPerBox) } };
            if (item.itemSource !== "NeededMedicine") {
                await this.medicineRepository.updateOne({ filter: { _id: item.medicineId }, data });
                continue;
            }

            let restored = await this.neededMedicineRepository.updateOne({ filter: { _id: item.medicineId }, data });
            // The needed medicine may have already been deleted (fully collected). The same barcode
            // may have been requested again since, otherwise re-create it from the sale's snapshot.
            if (restored.matchedCount === 0 && item.barcode) {
                restored = await this.neededMedicineRepository.updateOne({ filter: { barcode: item.barcode }, data });
            }
            if (restored.matchedCount === 0) {
                await this.neededMedicineRepository.createOne({
                    data: {
                        name: item.medicineName,
                        price: item.boxPrice,
                        barcode: item.barcode,
                        stripsPerBox: item.stripsPerBox,
                        packagingUnit: item.packagingUnit,
                        quantity: data.$inc.quantity,
                    },
                });
            }
        }
    }

    async create(data: CreateSaleDTO, cashierId: Types.ObjectId): Promise<ISale> {
        return runInTransaction(() => this.takeStockAndSave(data, cashierId));
    }

    // Must run in a transaction: any error undoes the stock already taken.
    private async takeStockAndSave({ items, discount, paymentType, notes, requestId }: CreateSaleDTO, cashierId: Types.ObjectId): Promise<ISale> {
        if (requestId) {
            const saved = await this.saleRepository.findOne({ filter: { requestId, cashierId } });
            if (saved) {
                return saved;
            }
        }

        const saleItems: ISaleItem[] = [];
        let subtotal = 0;

        for (const item of items) {
            // A fixed service (weighing, InBody, nebulizer session, ...) has no stock to
            // check or decrement — it's just a name and a price.
            if (item.source === "service") {
                const service = await this.serviceRepository.findById({ id: item.medicineId });
                if (!service) {
                    throw new NotFoundException(`Service not found: ${item.medicineId}`);
                }
                if (!service.isActive) {
                    throw new BadRequestException(`Service is not active: ${service.name}`);
                }

                const total = roundMoney(service.price * item.quantity);
                subtotal = roundMoney(subtotal + total);

                saleItems.push({
                    medicineId: service._id as Types.ObjectId,
                    medicineName: service.name,
                    quantity: item.quantity,
                    price: service.price,
                    total,
                    itemSource: "Service",
                    unit: "box",
                    boxPrice: service.price,
                });
                continue;
            }

            const isNeeded = item.source === "neededMedicine";
            const repository = isNeeded ? this.neededMedicineRepository : this.medicineRepository;

            const medicine = await repository.findById({ id: item.medicineId });
            if (!medicine) {
                throw new NotFoundException(`Medicine not found: ${item.medicineId}`);
            }
            if (!isNeeded && !medicine.isActive) {
                throw new BadRequestException(`Medicine is not active: ${medicine.name}`);
            }
            if (item.unit === "strip" && !medicine.stripsPerBox) {
                throw new BadRequestException(`This medicine is not sold by strips: ${medicine.name}`);
            }

            const unitPrice = item.unit === "strip"
                // Whole-number strip price, same rounding as the pricePerStrip virtual.
                ? Math.round(medicine.price / (medicine.stripsPerBox as number))
                : medicine.price;

            const total = roundMoney(lineTotalForSaleItem(item.quantity, item.unit, medicine.price, medicine.stripsPerBox));
            subtotal = roundMoney(subtotal + total);

            saleItems.push({
                medicineId: medicine._id as Types.ObjectId,
                medicineName: medicine.name,
                barcode: medicine.barcode,
                quantity: item.quantity,
                price: unitPrice,
                total,
                itemSource: isNeeded ? "NeededMedicine" : "Medicine",
                unit: item.unit,
                boxPrice: medicine.price,
                stripsPerBox: medicine.stripsPerBox,
                packagingUnit: medicine.packagingUnit || "علبة",
            });
        }

        const total = roundMoney(subtotal - discount);
        if (total < 0) {
            throw new BadRequestException("Discount cannot be greater than subtotal");
        }

        for (const item of saleItems) {
            if (item.itemSource === "Service") {
                continue; // no stock to touch
            }
            const delta = stockDelta(item.unit, item.quantity, item.stripsPerBox);
            const isNeeded = item.itemSource === "NeededMedicine";
            const repository = isNeeded ? this.neededMedicineRepository : this.medicineRepository;
            // Only matches while enough is left, so stock can never go below zero.
            const result = await repository.updateOne({
                filter: { _id: item.medicineId, quantity: { $gte: delta } },
                data: { $inc: { quantity: -delta } },
            });
            if (result.matchedCount === 0) {
                throw new BadRequestException(`Insufficient quantity for: ${item.medicineName}`);
            }
            // Once a needed medicine has been fully collected by the customer, remove it
            // from the "Needed Medicines" list so only the still-pending requests remain.
            if (isNeeded) {
                await this.neededMedicineRepository.deleteOne({ filter: { _id: item.medicineId, quantity: { $lte: 0 } } });
            }
        }

        return this.saleRepository.createOne({
            data: {
                items: saleItems,
                subtotal,
                discount,
                total,
                cashierId,
                paymentType,
                notes,
                requestId,
                status: SaleStatusEnum.Completed,
            },
        });
    }

    async list(query: ListSalesQueryDTO): Promise<{ data: ISale[], pagination: IPagination; }> {
        const { status, startDate, endDate, invoiceNumber, page = 1, limit = 20 } = query;

        const filter: QueryFilter<ISale> = {};
        if (status) {
            filter.status = status;
        }
        if (invoiceNumber) {
            filter.invoiceNumber = { $regex: escapeRegex(invoiceNumber.trim()), $options: "i" };
        }
        if (startDate || endDate) {
            filter.createdAt = {};
            if (startDate) {
                const { start } = toLocalDayRange(startDate);
                filter.createdAt.$gte = start;
            }
            if (endDate) {
                const { end } = toLocalDayRange(endDate);
                filter.createdAt.$lt = end;
            }
        }

        const [data, total] = await Promise.all([
            this.saleRepository.find({
                filter,
                // Read-only listing (nothing here is ever saved back), and the Sale schema has
                // no virtuals, so a lean query skips document hydration entirely.
                options: { page, limit, sort: { createdAt: -1 }, populate: [{ path: "cashierId", select: "firstName lastName" }, { path: "cancelledBy", select: "firstName lastName" }], lean: true },
            }),
            this.saleRepository.count({ filter }),
        ]);

        return {
            data: await applyCurrentNamesToSales(data, {
                medicineRepository: this.medicineRepository,
                neededMedicineRepository: this.neededMedicineRepository,
                serviceRepository: this.serviceRepository,
            }),
            pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        };
    }

    async getById(id: string): Promise<ISale> {
        const sale = await this.saleRepository.findById({
            id,
            options: { populate: [{ path: "cashierId", select: "firstName lastName" }, { path: "cancelledBy", select: "firstName lastName" }] },
        });
        if (!sale) {
            throw new NotFoundException("Sale not found");
        }
        return applyCurrentNamesToSale(sale, {
            medicineRepository: this.medicineRepository,
            neededMedicineRepository: this.neededMedicineRepository,
            serviceRepository: this.serviceRepository,
        });
    }

    async cancel(id: string, cancelledBy: Types.ObjectId) {
        const sale = await this.saleRepository.findById({ id });
        if (!sale) {
            throw new NotFoundException("Sale not found");
        }
        await runInTransaction(async () => {
            // Only one of two simultaneous cancels can match, so stock is returned once.
            const claimed = await this.saleRepository.updateOne({
                filter: { _id: sale._id, status: { $ne: SaleStatusEnum.Cancelled } },
                data: { status: SaleStatusEnum.Cancelled, cancelledBy, cancelledAt: new Date() },
            });
            if (claimed.matchedCount === 0) {
                throw new ConflictException("Sale is already cancelled");
            }
            await this.returnStock(sale.items);
        });

        const cancelledSale = await this.saleRepository.findById({
            id,
            options: { populate: [{ path: "cashierId", select: "firstName lastName" }, { path: "cancelledBy", select: "firstName lastName" }] },
        });
        if (!cancelledSale) {
            throw new NotFoundException("Sale not found");
        }
        return applyCurrentNamesToSale(cancelledSale, {
            medicineRepository: this.medicineRepository,
            neededMedicineRepository: this.neededMedicineRepository,
            serviceRepository: this.serviceRepository,
        });
    }

    async dailyReport({ date }: DailyReportQueryDTO): Promise<IDailyReport> {
        const reportDate = date ? new Date(date) : new Date();
        const dayKey = date || formatLocalDate(reportDate);
        const { start: startOfDay, end: endOfDay } = toLocalDayRange(dayKey);

        const sales = await this.saleRepository.find({
            filter: { createdAt: { $gte: startOfDay, $lt: endOfDay } },
            options: { lean: true },
        });

        const completedSales = sales.filter((sale) => sale.status === SaleStatusEnum.Completed);
        const cancelledSales = sales.filter((sale) => sale.status === SaleStatusEnum.Cancelled);

        const totalRevenue = roundMoney(completedSales.reduce((sum, sale) => sum + sale.total, 0));
        const totalDiscount = roundMoney(completedSales.reduce((sum, sale) => sum + sale.discount, 0));
        const totalItems = completedSales.reduce(
            (sum, sale) => sum + sale.items.reduce((itemSum: number, item: ISaleItem) => itemSum + item.quantity, 0),
            0,
        );
        const paymentSummary = {
            cash: { count: 0, total: 0 },
            visa: { count: 0, total: 0 },
        };

        for (const sale of completedSales) {
            if (sale.paymentType === PaymentTypeEnum.Visa) {
                paymentSummary.visa.count += 1;
                paymentSummary.visa.total = roundMoney(paymentSummary.visa.total + sale.total);
            } else {
                // Sales created before payment type tracking are treated as cash.
                paymentSummary.cash.count += 1;
                paymentSummary.cash.total = roundMoney(paymentSummary.cash.total + sale.total);
            }
        }

        return {
            date: reportDate,
            totalSales: sales.length,
            completedSales: completedSales.length,
            cancelledSales: cancelledSales.length,
            totalRevenue,
            totalDiscount,
            totalItems,
            averageSale: completedSales.length > 0 ? roundMoney(totalRevenue / completedSales.length) : 0,
            paymentSummary,
        };
    }

    // Per-medicine (and per-service) totals for a day, built purely from that day's
    // completed sales. Only "Completed" sales are read, so a cancelled invoice — or one
    // cancelled after the fact — is automatically excluded with nothing to subtract by hand.
    async dailyMedicineSummary({ date }: DailyReportQueryDTO): Promise<IDailyMedicineSummary> {
        const reportDate = date ? new Date(date) : new Date();
        const dayKey = date || formatLocalDate(reportDate);
        const { start: startOfDay, end: endOfDay } = toLocalDayRange(dayKey);

        const sales = await this.saleRepository.find({
            filter: {
                createdAt: { $gte: startOfDay, $lt: endOfDay },
                status: SaleStatusEnum.Completed,
            },
            options: { lean: true },
        });

        const medicineTotals = new Map<string, IDailyMedicineSummaryItem>();
        const serviceTotals = new Map<string, IDailyServiceSummaryItem>();
        const allItems: ISaleItem[] = [];

        for (const sale of sales) {
            for (const item of sale.items) {
                allItems.push(item);

                if (item.itemSource === "Service") {
                    const groupKey = saleItemGroupKey(item);
                    const existing = serviceTotals.get(groupKey);
                    if (existing) {
                        existing.quantitySold += item.quantity;
                        existing.revenue = roundMoney(existing.revenue + item.total);
                    } else {
                        serviceTotals.set(groupKey, {
                            serviceId: item.medicineId.toString(),
                            name: item.medicineName,
                            quantitySold: item.quantity,
                            revenue: item.total,
                        });
                    }
                    continue;
                }

                // A box sale and a strip sale of the same medicine are the same drug leaving
                // the pharmacy, just counted in different units — convert a box sale into its
                // strip-equivalent (using this item's own stripsPerBox snapshot) so both add
                // into the same running total, exactly like stock quantity already does.
                const soldInStrips = (item.stripsPerBox && item.unit === "box")
                    ? item.quantity * item.stripsPerBox
                    : item.quantity;

                const groupKey = saleItemGroupKey(item);
                const existing = medicineTotals.get(groupKey);
                if (existing) {
                    existing.quantitySold += soldInStrips;
                    existing.revenue = roundMoney(existing.revenue + item.total);
                } else {
                    medicineTotals.set(groupKey, {
                        medicineId: item.medicineId.toString(),
                        itemSource: item.itemSource,
                        name: item.medicineName,
                        quantitySold: soldInStrips,
                        stripsPerBox: item.stripsPerBox,
                        packagingUnit: item.packagingUnit,
                        revenue: item.total,
                    });
                }
            }
        }

        const lookup = await buildItemDisplayLookup(allItems, {
            medicineRepository: this.medicineRepository,
            neededMedicineRepository: this.neededMedicineRepository,
            serviceRepository: this.serviceRepository,
        });

        const medicines = Array.from(medicineTotals.values()).map((entry) => {
            const catalogItem: ISaleItem = {
                medicineId: new Types.ObjectId(entry.medicineId),
                medicineName: entry.name,
                quantity: 0,
                price: 0,
                total: 0,
                itemSource: entry.itemSource,
                unit: "box",
                boxPrice: 0,
            };
            entry.name = resolveItemDisplayName(catalogItem, lookup);

            const catalog = resolveItemCatalogEntry(catalogItem, lookup);
            if (catalog?.stripsPerBox) {
                entry.stripsPerBox = catalog.stripsPerBox;
            }
            if (catalog?.packagingUnit) {
                entry.packagingUnit = catalog.packagingUnit;
            }

            if (entry.stripsPerBox) {
                entry.boxesSold = Math.floor(entry.quantitySold / entry.stripsPerBox);
                entry.remainderStripsSold = entry.quantitySold % entry.stripsPerBox;
            }
            return entry;
        });

        const services = Array.from(serviceTotals.values()).map((entry) => {
            const catalogItem: ISaleItem = {
                medicineId: new Types.ObjectId(entry.serviceId),
                medicineName: entry.name,
                quantity: 0,
                price: 0,
                total: 0,
                itemSource: "Service",
                unit: "box",
                boxPrice: 0,
            };
            entry.name = resolveItemDisplayName(catalogItem, lookup);
            return entry;
        });

        return {
            date: reportDate,
            // Highest-earning medicine first — sorted by revenue, not units/strips sold.
            medicines: medicines.sort((a, b) => b.revenue - a.revenue),
            services: services.sort((a, b) => b.revenue - a.revenue),
        };
    }
}

export default new SaleService();
