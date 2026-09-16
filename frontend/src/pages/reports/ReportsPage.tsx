import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  Receipt,
  TrendingUp,
  Ban,
  Percent,
  Banknote,
  CreditCard,
  Trophy,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/Table";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageSpinner } from "@/components/ui/Spinner";
import { saleApi } from "@/api/sale";
import { formatCurrency, formatDateInput, packagingLabel } from "@/lib/utils";

export function ReportsPage() {
  const [date, setDate] = useState(formatDateInput());

  const { data: report, isLoading: loadingReport } = useQuery({
    queryKey: ["daily-report", date],
    queryFn: async () => {
      const { data } = await saleApi.dailyReport(date);
      return data.data;
    },
  });

  const { data: summary, isLoading: loadingSummary } = useQuery({
    queryKey: ["daily-medicine-summary", date],
    queryFn: async () => {
      const { data } = await saleApi.dailyMedicineSummary(date);
      return data.data;
    },
  });

  // The backend's dailyMedicineSummary already returns these sorted by revenue
  // descending, so no need to re-sort (or copy) them here.
  const sortedMedicines = summary?.medicines || [];
  const sortedServices = summary?.services || [];

  const chartData = sortedMedicines.slice(0, 8).map((m) => ({
    name: m.name.length > 12 ? `${m.name.slice(0, 12)}…` : m.name,
    revenue: m.revenue,
  }));

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-extrabold text-ink-900">التقارير</h1>
          <p className="text-sm text-ink-500">أداء المبيعات اليومي والأدوية الأكثر تحقيقًا للإيرادات</p>
        </div>
        <div className="w-full sm:w-56">
          <Input label="التاريخ" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>

      {loadingReport ? (
        <PageSpinner />
      ) : report ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            icon={Receipt}
            label="عدد الفواتير"
            value={String(report.totalSales)}
            sub={`${report.completedSales} مكتملة`}
          />
          <StatCard
            icon={TrendingUp}
            label="إجمالي الإيرادات"
            value={formatCurrency(report.totalRevenue)}
            accent="success"
          />
          <StatCard icon={Percent} label="متوسط الفاتورة" value={formatCurrency(report.averageSale)} />
          <StatCard
            icon={Ban}
            label="فواتير ملغاة"
            value={String(report.cancelledSales)}
            accent={report.cancelledSales > 0 ? "danger" : undefined}
          />
          <StatCard icon={Percent} label="إجمالي الخصومات" value={formatCurrency(report.totalDiscount)} />
          <StatCard icon={Receipt} label="عدد الأصناف المباعة" value={String(report.totalItems)} />
          <StatCard
            icon={Banknote}
            label="مبيعات نقدية"
            value={formatCurrency(report.paymentSummary.cash.total)}
            sub={`${report.paymentSummary.cash.count} فاتورة`}
          />
          <StatCard
            icon={CreditCard}
            label="مبيعات فيزا"
            value={formatCurrency(report.paymentSummary.visa.total)}
            sub={`${report.paymentSummary.visa.count} فاتورة`}
          />
        </div>
      ) : (
        <EmptyState title="لا توجد بيانات لهذا اليوم" />
      )}

      {sortedMedicines.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-warning-600" />
              أعلى الأدوية إيرادًا
            </CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 8, left: 8, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-ink-100)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--color-ink-500)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--color-ink-500)" }} />
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value))}
                  contentStyle={{
                    borderRadius: 10,
                    border: "1px solid var(--color-ink-100)",
                    fontFamily: "var(--font-sans)",
                  }}
                />
                <Bar dataKey="revenue" fill="var(--color-brand-500)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>إجمالي مبيعات الأدوية (مرتبة حسب الإيراد)</CardTitle>
        </CardHeader>
        {loadingSummary ? (
          <PageSpinner />
        ) : sortedMedicines.length === 0 ? (
          <EmptyState title="لا توجد مبيعات أدوية في هذا اليوم" />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>#</TH>
                <TH>اسم الدواء</TH>
                <TH>الكمية المباعة</TH>
                <TH className="text-left">الإيراد</TH>
              </TR>
            </THead>
            <TBody>
              {sortedMedicines.map((m, i) => (
                <TR key={m.medicineId}>
                  <TD className="text-ink-400">{i + 1}</TD>
                  <TD className="font-semibold text-ink-900">{m.name}</TD>
                  <TD>
                    {m.stripsPerBox && m.stripsPerBox > 1 ? (
                      <span>
                        {m.boxesSold || 0} {packagingLabel(m.packagingUnit)}
                        {m.remainderStripsSold ? ` + ${m.remainderStripsSold} شريط` : ""}
                      </span>
                    ) : (
                      `${m.quantitySold} ${packagingLabel(m.packagingUnit)}`
                    )}
                  </TD>
                  <TD className="text-left font-extrabold text-brand-700">{formatCurrency(m.revenue)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>

      {sortedServices.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>إجمالي مبيعات الخدمات</CardTitle>
          </CardHeader>
          <Table>
            <THead>
              <TR>
                <TH>#</TH>
                <TH>اسم الخدمة</TH>
                <TH>عدد المرات</TH>
                <TH className="text-left">الإيراد</TH>
              </TR>
            </THead>
            <TBody>
              {sortedServices.map((s, i) => (
                <TR key={s.serviceId}>
                  <TD className="text-ink-400">{i + 1}</TD>
                  <TD className="font-semibold text-ink-900">{s.name}</TD>
                  <TD>{s.quantitySold}</TD>
                  <TD className="text-left font-extrabold text-brand-700">{formatCurrency(s.revenue)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub?: string;
  accent?: "success" | "danger";
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-ink-500">{label}</p>
        <span
          className={
            accent === "success"
              ? "flex h-8 w-8 items-center justify-center rounded-lg bg-success-100 text-success-600"
              : accent === "danger"
              ? "flex h-8 w-8 items-center justify-center rounded-lg bg-danger-100 text-danger-600"
              : "flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600"
          }
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2 text-xl font-extrabold text-ink-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-ink-400">{sub}</p>}
    </Card>
  );
}
