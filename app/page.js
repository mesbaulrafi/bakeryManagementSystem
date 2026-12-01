"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  TrendingUp,
  Wallet,
  AlertCircle,
  ShoppingCart,
  HandCoins,
  AlertTriangle,
  Clock,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Wheat,
} from "lucide-react";
import {
  useBakeryStore,
  formatBDT,
  getStaff7DayAdvanceTotal,
  getCashReceivedForDate,
} from "@/store/useBakeryStore";
import { getRelativeDate } from "@/data/bakeryMockData";

export default function DashboardPage() {
  const sales = useBakeryStore((s) => s.sales);
  const rawMaterials = useBakeryStore((s) => s.rawMaterials);
  const materialLogs = useBakeryStore((s) => s.materialLogs);
  const staff = useBakeryStore((s) => s.staff);
  const dailyDoughLogs = useBakeryStore((s) => s.dailyDoughLogs) || [];
  const dailyExpenses = useBakeryStore((s) => s.dailyExpenses) || [];

  const [dateFilter, setDateFilter] = useState("Today"); // "Today" | "Yesterday" | "Last 7 Days"

  const today = getRelativeDate(0);
  const yesterday = getRelativeDate(1);
  const sevenDaysAgo = getRelativeDate(6);

  const isDateInRange = (dateStr) => {
    if (!dateStr) return false;
    if (dateFilter === "Today") return dateStr === today;
    if (dateFilter === "Yesterday") return dateStr === yesterday;
    return dateStr >= sevenDaysAgo && dateStr <= today;
  };

  const periodSales = sales.filter((s) => isDateInRange(s.date));
  const periodTotalSales = periodSales.reduce(
    (sum, s) => sum + Number(s.totalBill || 0),
    0
  );

  const periodCashReceived = useMemo(() => {
    if (dateFilter === "Today") return getCashReceivedForDate(sales, today);
    if (dateFilter === "Yesterday") return getCashReceivedForDate(sales, yesterday);
    let total = 0;
    for (let i = 0; i < 7; i++) {
      total += getCashReceivedForDate(sales, getRelativeDate(i));
    }
    return total;
  }, [sales, dateFilter, today, yesterday]);

  const totalCustomerDue = sales.reduce(
    (sum, s) => sum + Number(s.dueAmount || 0),
    0
  );

  const periodDoughLogs = dailyDoughLogs.filter((l) => isDateInRange(l.date));
  const periodDoughBatches = periodDoughLogs.reduce(
    (sum, l) => sum + Number(l.totalBatchCount || 0),
    0
  );
  const periodDoughCost = periodDoughLogs.reduce(
    (sum, l) => sum + Number(l.grandTotalCost || 0),
    0
  );
  const periodFlourUsed = periodDoughLogs.reduce((sum, l) => {
    const flour = (l.totalMaterialsUsed || []).find((m) => m.materialId === "rm-1");
    return sum + Number(flour?.totalQty || 0);
  }, 0);

  const periodRawMaterialExpense =
    materialLogs
      .filter((log) => log.type === "IN" && isDateInRange(log.date))
      .reduce((sum, log) => sum + Number(log.cost || 0), 0) + periodDoughCost;

  const totalAdvancesLast7Days = staff.reduce(
    (sum, worker) => sum + getStaff7DayAdvanceTotal(worker),
    0
  );

  // 7-Day Sales vs Expense Chart Data
  const chartData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const dateStr = getRelativeDate(i);
      const daySales = sales
        .filter((s) => s.date === dateStr)
        .reduce((sum, s) => sum + Number(s.totalBill || 0), 0);
      const dayMatIn = materialLogs
        .filter((l) => l.type === "IN" && l.date === dateStr)
        .reduce((sum, l) => sum + Number(l.cost || 0), 0);
      const dayDough = dailyDoughLogs
        .filter((l) => l.date === dateStr)
        .reduce((sum, l) => sum + Number(l.grandTotalCost || 0), 0);
      const dayOtherExp = dailyExpenses
        .filter((e) => e.date === dateStr)
        .reduce((sum, e) => sum + Number(e.amount || 0), 0);
      const dayExpense = dayMatIn + dayDough + dayOtherExp;

      const label = i === 0 ? "Today" : i === 1 ? "Yest" : dateStr.slice(5);
      days.push({ dateStr, label, sales: daySales, expense: dayExpense });
    }
    const maxVal = Math.max(
      1000,
      ...days.map((d) => Math.max(d.sales, d.expense))
    );
    return { days, maxVal };
  }, [sales, materialLogs, dailyDoughLogs, dailyExpenses]);

  const lowStockMaterials = rawMaterials.filter(
    (m) => m.currentStock < m.minAlertLevel
  );

  const kpiCards = [
    {
      label: `${dateFilter}'s Total Sales`,
      value: formatBDT(periodTotalSales),
      sub: `${periodSales.length} order${periodSales.length === 1 ? "" : "s"}`,
      icon: TrendingUp,
      accent: "bg-amber-100 text-amber-800 border-amber-200",
    },
    {
      label: `${dateFilter}'s Cash Received`,
      value: formatBDT(periodCashReceived),
      sub: "Bills + baki collected",
      icon: Wallet,
      accent: "bg-emerald-100 text-emerald-800 border-emerald-200",
    },
    {
      label: "Total Customer Due / Baki",
      value: formatBDT(totalCustomerDue),
      sub: `${sales.filter((s) => s.dueAmount > 0).length} pending baki accounts`,
      icon: AlertCircle,
      accent: "bg-rose-100 text-rose-800 border-rose-200",
    },
    {
      label: `${dateFilter}'s Raw Material Expense`,
      value: formatBDT(periodRawMaterialExpense),
      sub: "Stock-in purchases + dough usage",
      icon: ShoppingCart,
      accent: "bg-sky-100 text-sky-800 border-sky-200",
    },
    {
      label: "Staff Advances Paid (Last 7 Days)",
      value: formatBDT(totalAdvancesLast7Days),
      sub: `Across ${staff.length} active workers`,
      icon: HandCoins,
      accent: "bg-violet-100 text-violet-800 border-violet-200",
    },
  ];

  const recentSales = periodSales.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Date Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-xs font-semibold text-stone-500">
          Showing metrics for:{" "}
          <span className="text-stone-900 font-bold">{dateFilter}</span>
        </p>
        <div className="inline-flex p-1 rounded-xl bg-stone-200/70">
          {["Today", "Yesterday", "Last 7 Days"].map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => setDateFilter(range)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                dateFilter === range
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      {/* Live KPI Cards */}
      <section aria-label="Key Performance Indicators">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="bg-white rounded-2xl border border-stone-200/90 p-4 shadow-xs flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-stone-500 leading-snug">
                    {card.label}
                  </span>
                  <span
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${card.accent}`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                </div>
                <div>
                  <p className="text-2xl font-bold text-stone-900 tabular-nums tracking-tight">
                    {card.value}
                  </p>
                  <p className="text-[11px] text-stone-500 mt-1">{card.sub}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Today's Dough Batches Quick Widget */}
      <section className="bg-white rounded-2xl border border-stone-200/90 shadow-xs p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <Wheat className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-stone-900">
              {dateFilter}&apos;s Dough Batches (আজকের খামির)
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Total Batches:{" "}
              <strong className="text-stone-900">{periodDoughBatches}টি কাজ</strong>{" "}
              · Flour (Moyda) Used:{" "}
              <strong className="text-stone-900">{periodFlourUsed} kg</strong> ·
              Dough Cost:{" "}
              <strong className="text-amber-800">
                {formatBDT(periodDoughCost)}
              </strong>
            </p>
          </div>
        </div>
        <Link
          href="/dough"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0 transition-colors print:hidden"
        >
          Manage Dough / খামির <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </section>

      {/* 7-Day Sales vs Expense Visual Chart */}
      <section className="bg-white rounded-2xl border border-stone-200/90 shadow-xs p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm font-bold text-stone-900">
              7-Day Sales vs Expense Trend
            </h2>
            <p className="text-xs text-stone-500">
              Daily total sales compared against material purchases, dough & overhead
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 text-stone-700">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" />
              Sales (৳)
            </span>
            <span className="inline-flex items-center gap-1.5 text-stone-700">
              <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block" />
              Expense (৳)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4 border-b border-stone-200 pb-2">
          {chartData.days.map((d) => {
            const salesH = Math.round((d.sales / chartData.maxVal) * 100);
            const expH = Math.round((d.expense / chartData.maxVal) * 100);
            return (
              <div
                key={d.dateStr}
                className="flex flex-col items-center justify-end h-full gap-1.5 group"
                title={`${d.dateStr} — Sales: ${formatBDT(d.sales)} | Expense: ${formatBDT(d.expense)}`}
              >
                <div className="w-full flex items-end justify-center gap-1 h-32">
                  <div
                    className="w-3 sm:w-5 rounded-t-md bg-amber-500 transition-all group-hover:bg-amber-600"
                    style={{ height: `${Math.max(4, salesH)}%` }}
                  />
                  <div
                    className="w-3 sm:w-5 rounded-t-md bg-rose-500 transition-all group-hover:bg-rose-600"
                    style={{ height: `${Math.max(4, expH)}%` }}
                  />
                </div>
                <span className="text-[10px] sm:text-xs font-medium text-stone-500">
                  {d.label}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Low Stock Alerts + Active Shift & Task Board */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Low Stock Alerts Panel */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200/90 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-2 bg-rose-50/50">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <h2 className="text-sm font-bold text-stone-900">
                Low Stock Alerts
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700">
                {lowStockMaterials.length}
              </span>
            </div>
            <Link
              href="/stock"
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-900 print:hidden"
            >
              Manage Stock <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-4 flex-1">
            {lowStockMaterials.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-8 text-stone-500">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-2" />
                <p className="text-sm font-semibold text-stone-700">
                  All Raw Materials Sufficient
                </p>
                <p className="text-xs text-stone-500 mt-0.5">
                  Every item is above its minimum alert level.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {lowStockMaterials.map((item) => {
                  const pct = Math.min(
                    100,
                    Math.round((item.currentStock / item.minAlertLevel) * 100)
                  );
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl border border-rose-200/80 bg-rose-50/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-stone-900">
                          {item.name}
                        </p>
                        <span className="text-xs font-bold text-rose-700 tabular-nums">
                          {item.currentStock} {item.unit} left
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-stone-500 mt-1">
                        <span>
                          Min Alert: {item.minAlertLevel} {item.unit}
                        </span>
                        <span>Rate: {formatBDT(item.unitPrice)}/{item.unit}</span>
                      </div>
                      <div className="mt-2 h-1.5 w-full rounded-full bg-rose-100 overflow-hidden">
                        <div
                          className="h-full bg-rose-500 rounded-full"
                          style={{ width: `${Math.max(8, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Active Shift & Task Board */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200/90 shadow-xs overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-2 bg-amber-50/40">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-700 shrink-0" />
              <h2 className="text-sm font-bold text-stone-900">
                Active Shift & Task Board
              </h2>
            </div>
            <Link
              href="/manpower"
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-900 print:hidden"
            >
              View Manpower <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-stone-100">
            {staff.map((worker) => (
              <div
                key={worker.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-stone-50/60 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-stone-900">
                      {worker.name}
                    </p>
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-stone-100 text-stone-700">
                      {worker.role}
                    </span>
                    {worker.presentToday ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" /> Present
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-stone-100 text-stone-600 border border-stone-200">
                        <XCircle className="w-3 h-3" /> Absent
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-500 mt-1">
                    Task:{" "}
                    <span className="font-medium text-stone-800">
                      {worker.todayTask}
                    </span>
                  </p>
                </div>

                <div className="shrink-0">
                  <span className="inline-block px-2.5 py-1 rounded-lg text-[11px] font-medium bg-amber-50 text-amber-900 border border-amber-200/70">
                    {worker.shift}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Sales Table */}
      <section className="bg-white rounded-2xl border border-stone-200/90 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-stone-900">Recent Sales</h2>
            <p className="text-xs text-stone-500">
              Latest retail & wholesale bakery bills with live baki status
            </p>
          </div>
          <Link
            href="/sales"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 transition-colors print:hidden"
          >
            New Sale / Baki <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Mobile Card View */}
        <div className="divide-y divide-stone-100 md:hidden">
          {recentSales.map((sale) => (
            <div key={sale.id} className="p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-stone-900">
                    {sale.customerName}
                  </p>
                  <p className="text-[11px] text-stone-500">
                    {sale.id} · {sale.date} · {sale.customerType}
                  </p>
                </div>
                {sale.dueAmount === 0 ? (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                    Paid
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-800">
                    Due {formatBDT(sale.dueAmount)}
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-600">
                {sale.items.map((i) => `${i.name} ×${i.qty}`).join(", ")}
              </p>
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-stone-500">
                  Paid: <strong className="text-stone-800">{formatBDT(sale.paidAmount)}</strong>
                </span>
                <span className="font-bold text-stone-900 tabular-nums">
                  Total: {formatBDT(sale.totalBill)}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-stone-50/80 border-b border-stone-200/80 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                <th className="py-3 px-5">Order</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Items</th>
                <th className="py-3 px-4 text-right">Total Bill</th>
                <th className="py-3 px-4 text-right">Paid</th>
                <th className="py-3 px-4 text-right">Due / Baki</th>
                <th className="py-3 px-5 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-sm">
              {recentSales.map((sale) => (
                <tr key={sale.id} className="hover:bg-amber-50/30 transition-colors">
                  <td className="py-3 px-5 whitespace-nowrap">
                    <p className="font-semibold text-stone-900">{sale.id}</p>
                    <p className="text-xs text-stone-500">{sale.date}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-stone-900">{sale.customerName}</p>
                    <p className="text-xs text-stone-500">
                      {sale.customerType} · {sale.phone}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-xs text-stone-600 max-w-xs">
                    {sale.items.map((i) => `${i.name} ×${i.qty}`).join(", ")}
                  </td>
                  <td className="py-3 px-4 text-right font-semibold tabular-nums">
                    {formatBDT(sale.totalBill)}
                  </td>
                  <td className="py-3 px-4 text-right text-emerald-700 font-medium tabular-nums">
                    {formatBDT(sale.paidAmount)}
                  </td>
                  <td className="py-3 px-4 text-right text-rose-700 font-semibold tabular-nums">
                    {formatBDT(sale.dueAmount)}
                  </td>
                  <td className="py-3 px-5 text-center">
                    {sale.dueAmount === 0 ? (
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                        Paid
                      </span>
                    ) : (
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
                        Due
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
