import { QueryFilter, Types } from "mongoose";
import { BadRequestException, ConflictException, NotFoundException } from "../../common/exceptions";
import { ISale, ISaleItem } from "../../common/interfaces";
import { PaymentTypeEnum, SaleStatusEnum } from "../../common/enum";
import { MedicineRepository } from "../../DB/repository/medicine.repository";
import { NeededMedicineRepository } from "../../DB/repository/neededMedicine.repository";
import { ServiceRepository } from "../../DB/repository/service.repository";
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

// The invoice list is keyed off the pharmacy's local business day, not the host machine's
// timezone. A selected date like 2026-09-12 in the app means "the whole day in Africa/Cairo"
// (UTC+2), not "midnight in the server's timezone". Converting with an explicit +02:00 offset
// ensures sales created at 23:35Z on 2026-09-11 are treated as the next local business day.
function toLocalDayRange(dateString: string): { start: Date; end: Date; } {
    const start = new Date(`${dateString}T00:00:00+02:00`);
    const end = new Date(`${dateString}T23:59:59.999+02:00`);
    return { start, end };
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

    async create({ items, discount, paymentType, notes }: CreateSaleDTO, cashierId: Types.ObjectId): Promise<ISale> {
        const saleItems: ISaleItem[] = [];
        let subtotal = 0;
        const requestedStripsByMedicine = new Map<string, number>();
        // Cache each fetched medicine/needed-medicine doc by its "source:id" key so the
        // stock-sufficiency check below can reuse it instead of re-querying the same
        // document a second time.
        const fetchedByKey = new Map<string, { name: string; quantity: number; }>();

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

                const total = service.price * item.quantity;
                subtotal += total;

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

            const stripEquivalent = quantityToStrips(item.quantity, item.unit, medicine.stripsPerBox);
            const key = `${item.source}:${medicine._id.toString()}`;
            requestedStripsByMedicine.set(key, (requestedStripsByMedicine.get(key) || 0) + stripEquivalent);
            fetchedByKey.set(key, { name: medicine.name, quantity: medicine.quantity });

            const unitPrice = item.unit === "strip"
                // Whole-number strip price, same rounding as the pricePerStrip virtual.
                ? Math.round(medicine.price / (medicine.stripsPerBox as number))
                : medicine.price;

            const total = lineTotalForSaleItem(item.quantity, item.unit, medicine.price, medicine.stripsPerBox);
            subtotal += total;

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

        for (const [key, requestedStrips] of requestedStripsByMedicine) {
            // The doc was already fetched (and confirmed to exist) while building saleItems
            // above, and nothing has written to stock yet, so the cached quantity is current.
            const medicine = fetchedByKey.get(key) as { name: string; quantity: number; };
            if (requestedStrips > medicine.quantity) {
                throw new BadRequestException(`Insufficient quantity for: ${medicine.name}`);
            }
        }

        const total = subtotal - discount;
        if (total < 0) {
            throw new BadRequestException("Discount cannot be greater than subtotal");
        }

        const sale = await this.saleRepository.createOne({
            data: {
                items: saleItems,
                subtotal,
                discount,
                total,
                cashierId,
                paymentType,
                notes,
                status: SaleStatusEnum.Completed,
            },
        });

        for (const item of saleItems) {
            if (item.itemSource === "Service") {
                continue; // no stock to touch
            }

            const isNeeded = item.itemSource === "NeededMedicine";
            const delta = stockDelta(item.unit, item.quantity, item.stripsPerBox);

            if (isNeeded) {
                const updated = await this.neededMedicineRepository.findByIdAndUpdate({
                    id: item.medicineId.toString(),
                    data: { $inc: { quantity: -delta } },
                });
                // Once a needed medicine has been fully collected by the customer, remove it
                // from the "Needed Medicines" list so only the still-pending requests remain.
                if (updated && updated.quantity <= 0) {
                    await this.neededMedicineRepository.findByIdAndDelete({ id: item.medicineId.toString() });
                }
            } else {
                await this.medicineRepository.updateOne({
                    filter: { _id: item.medicineId },
                    data: { $inc: { quantity: -delta } },
                });
            }
        }

        return sale;
    }

    async list(query: ListSalesQueryDTO): Promise<{ data: ISale[], pagination: IPagination; }> {
        const { status, startDate, endDate, invoiceNumber, page = 1, limit = 20 } = query;

        const filter: QueryFilter<ISale> = {};
        if (status) {
            filter.status = status;
        }
        if (invoiceNumber) {
            filter.invoiceNumber = { $regex: invoiceNumber.trim(), $options: "i" };
        }
        if (startDate || endDate) {
            filter.createdAt = {};
            if (startDate) {
                const { start } = toLocalDayRange(startDate);
                filter.createdAt.$gte = start;
            }
            if (endDate) {
                const { end } = toLocalDayRange(endDate);
                filter.createdAt.$lte = end;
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
        if (sale.status === SaleStatusEnum.Cancelled) {
            throw new ConflictException("Sale is already cancelled");
        }

        for (const item of sale.items) {
            if (item.itemSource === "Service") {
                continue; // nothing to restore
            }

            const isNeeded = item.itemSource === "NeededMedicine";
            const delta = stockDelta(item.unit, item.quantity, item.stripsPerBox);

            if (isNeeded) {
                const restored = await this.neededMedicineRepository.updateOne({
                    filter: { _id: item.medicineId },
                    data: { $inc: { quantity: delta } },
                });
                // The needed medicine may have already been deleted (fully collected), so
                // re-create it using the snapshot saved on the sale item.
                if (restored.matchedCount === 0) {
                    await this.neededMedicineRepository.createOne({
                        data: {
                            name: item.medicineName,
                            price: item.boxPrice,
                            barcode: item.barcode,
                            stripsPerBox: item.stripsPerBox,
                            packagingUnit: item.packagingUnit,
                            quantity: delta,
                        },
                    });
                }
            } else {
                await this.medicineRepository.updateOne({
                    filter: { _id: item.medicineId },
                    data: { $inc: { quantity: delta } },
                });
            }
        }

        sale.status = SaleStatusEnum.Cancelled;
        sale.cancelledBy = cancelledBy;
        sale.cancelledAt = new Date();
        await sale.save();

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
        const dayKey = date || reportDate.toISOString().slice(0, 10);
        const { start: startOfDay, end: endOfDay } = toLocalDayRange(dayKey);

        const sales = await this.saleRepository.find({
            filter: { createdAt: { $gte: startOfDay, $lte: endOfDay } },
            options: { lean: true },
        });

        const completedSales = sales.filter((sale) => sale.status === SaleStatusEnum.Completed);
        const cancelledSales = sales.filter((sale) => sale.status === SaleStatusEnum.Cancelled);

        const totalRevenue = completedSales.reduce((sum, sale) => sum + sale.total, 0);
        const totalDiscount = completedSales.reduce((sum, sale) => sum + sale.discount, 0);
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
                paymentSummary.visa.total += sale.total;
            } else {
                // Sales created before payment type tracking are treated as cash.
                paymentSummary.cash.count += 1;
                paymentSummary.cash.total += sale.total;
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
            averageSale: completedSales.length > 0 ? totalRevenue / completedSales.length : 0,
            paymentSummary,
        };
    }

    // Per-medicine (and per-service) totals for a day, built purely from that day's
    // completed sales. Only "Completed" sales are read, so a cancelled invoice — or one
    // cancelled after the fact — is automatically excluded with nothing to subtract by hand.
    async dailyMedicineSummary({ date }: DailyReportQueryDTO): Promise<IDailyMedicineSummary> {
        const reportDate = date ? new Date(date) : new Date();
        const dayKey = date || reportDate.toISOString().slice(0, 10);
        const { start: startOfDay, end: endOfDay } = toLocalDayRange(dayKey);

        const sales = await this.saleRepository.find({
            filter: {
                createdAt: { $gte: startOfDay, $lte: endOfDay },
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
                        existing.revenue += item.total;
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
                    existing.revenue += item.total;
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
