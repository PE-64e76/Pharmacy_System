import { z } from "zod";
import { createSale, dailyReport, listSales } from "./sale.validation";

export type CreateSaleDTO = z.infer<typeof createSale.body>;
export type ListSalesQueryDTO = z.infer<typeof listSales.query>;
export type DailyReportQueryDTO = z.infer<typeof dailyReport.query>;
