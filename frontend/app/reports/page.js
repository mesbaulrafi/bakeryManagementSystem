"use client";

import { useMemo, useState } from "react";
import { FileSpreadsheet, Plus, Printer, TrendingDown, TrendingUp } from "lucide-react";
import {
  formatBDT,
  useBakeryStore,
} from "@/store/useBakeryStore";
import { EXPENSE_CATEGORIES, getRelativeDate } from "@/data/bakeryMockData";
import { getTranslator } from "@/data/translations";
import Modal from "@/components/Modal";

const EXPENSE_CATEGORY_LABELS = {
  "Gas & Electricity": "expenseGasElectricity",
  "Delivery Fuel / Van": "expenseDeliveryFuel",
  "Staff Nasta & Tea": "expenseStaffMeals",
  "Shop Rent": "expenseRent",
  "Packaging & Misc": "expensePackagingMisc",
  "Equipment / Repair": "expenseEquipmentRepair",
};

function getMonthValue(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function isInMonth(date, month) {
  return typeof date === "string" && date.slice(0, 7) === month;
}

export default function ReportsPage() {
  const sales = useBakeryStore((state) => state.sales) || [];
  const rawMaterials = useBakeryStore((state) => state.rawMaterials) || [];
  const materialLogs = useBakeryStore((state) => state.materialLogs) || [];
  const dailyDoughLogs = useBakeryStore((state) => state.dailyDoughLogs) || [];
  const staff = useBakeryStore((state) => state.staff) || [];
  const salarySettlements =
    useBakeryStore((state) => state.salarySettlements) || [];
  const dailyExpenses = useBakeryStore((state) => state.dailyExpenses) || [];
  const wastageLogs = useBakeryStore((state) => state.wastageLogs) || [];
  const shopProfile = useBakeryStore((state) => state.shopProfile);
  const addDailyExpense = useBakeryStore((state) => state.addDailyExpense);
  const addWastageLoss = useBakeryStore((state) => state.addWastageLoss);
  const showToast = useBakeryStore((state) => state.showToast);
  const language = useBakeryStore((state) => state.language) || "en";
  const t = getTranslator(language);

  const [selectedMonth, setSelectedMonth] = useState(() => getMonthValue());
  const [wastageModalOpen, setWastageModalOpen] = useState(false);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [itemName, setItemName] = useState("");
  const [wastageQty, setWastageQty] = useState("");
  const [lossAmount, setLossAmount] = useState("");
  const [wastageDate, setWastageDate] = useState(getRelativeDate(0));
  const [wastageNote, setWastageNote] = useState("");
  const [expenseTitle, setExpenseTitle] = useState(EXPENSE_CATEGORIES[0]);
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState(getRelativeDate(0));
  const [expenseNote, setExpenseNote] = useState("");
  const [formError, setFormError] = useState("");

  const monthEntryDate =
    selectedMonth === getMonthValue() ? getRelativeDate(0) : `${selectedMonth}-01`;

  const totals = useMemo(() => {
    const monthlySales = sales
      .filter((sale) => isInMonth(sale.date, selectedMonth))
      .reduce((sum, sale) => sum + Number(sale.totalBill || 0), 0);

    const rawMaterialCost = materialLogs
      .filter(
        (log) =>
          log.type === "OUT" &&
          !String(log.note || "").toLowerCase().includes("dough production") &&
          !String(log.note || "").includes("খামির") &&
          isInMonth(log.date, selectedMonth)
      )
      .reduce((sum, log) => {
        const recordedCost = Number(log.cost || 0);
        const material = rawMaterials.find((item) => item.id === log.materialId);
        const estimatedCost =
          Number(log.quantity || 0) * Number(material?.unitPrice || 0);
        return sum + (recordedCost > 0 ? recordedCost : estimatedCost);
      }, 0);

    const doughCost = dailyDoughLogs
      .filter((log) => isInMonth(log.date, selectedMonth))
      .reduce((sum, log) => sum + Number(log.grandTotalCost || 0), 0);

    const settledPayroll = salarySettlements
      .filter((settlement) => isInMonth(settlement.date, selectedMonth))
      .reduce((sum, settlement) => sum + Math.max(0, Number(settlement.netPaid || 0)), 0);
    const settledAdvances = salarySettlements.reduce(
      (sum, settlement) =>
        sum +
        (settlement.advancePayments || [])
          .filter((advance) => isInMonth(advance.date, selectedMonth))
          .reduce((advanceSum, advance) => advanceSum + Number(advance.amount || 0), 0),
      0
    );
    const outstandingAdvances = staff.reduce(
      (sum, worker) =>
        sum +
        (worker.advancesLast7Days || [])
          .filter((advance) => isInMonth(advance.date, selectedMonth))
          .reduce((advanceSum, advance) => advanceSum + Number(advance.amount || 0), 0),
      0
    );
    const staffSalary = settledPayroll + settledAdvances + outstandingAdvances;

    const otherExpenses = dailyExpenses
      .filter((expense) => isInMonth(expense.date, selectedMonth))
      .reduce((sum, expense) => sum + Number(expense.amount || 0), 0);

    const wastageLoss = wastageLogs
      .filter((log) => isInMonth(log.date, selectedMonth))
      .reduce(
        (sum, log) => sum + Number(log.lossAmount ?? log.lossValue ?? 0),
        0
      );

    const totalExpenses =
      rawMaterialCost + doughCost + staffSalary + otherExpenses + wastageLoss;
    const netProfit = monthlySales - totalExpenses;
    const profitMargin = monthlySales > 0 ? (netProfit / monthlySales) * 100 : 0;

    return {
      monthlySales,
      rawMaterialCost,
      doughCost,
      staffSalary,
      otherExpenses,
      wastageLoss,
      totalExpenses,
      netProfit,
      profitMargin,
    };
  }, [
    dailyDoughLogs,
    dailyExpenses,
    materialLogs,
    rawMaterials,
    salarySettlements,
    sales,
    selectedMonth,
    staff,
    wastageLogs,
  ]);

  const openWastageModal = () => {
    setItemName("");
    setWastageQty("");
    setLossAmount("");
    setWastageDate(monthEntryDate);
    setWastageNote("");
    setFormError("");
    setWastageModalOpen(true);
  };

  const openExpenseModal = () => {
    setExpenseTitle(EXPENSE_CATEGORIES[0]);
    setExpenseAmount("");
    setExpenseDate(monthEntryDate);
    setExpenseNote("");
    setFormError("");
    setExpenseModalOpen(true);
  };

  const handleWastageSubmit = (event) => {
    event.preventDefault();
    const quantity = Number(wastageQty || 0);
    const amount = Number(lossAmount || 0);
    if (!itemName.trim() || quantity < 0 || amount <= 0 || !wastageDate) {
      setFormError(t("reportEntryRequired"));
      return;
    }

    const saved = addWastageLoss({
      itemName,
      qty: quantity,
      lossAmount: amount,
      date: wastageDate,
      note: wastageNote,
    });
    if (!saved) {
      setFormError(t("reportEntryRequired"));
      return;
    }
    showToast(`${t("wastageLoss")}: ${formatBDT(amount)}`);
    setWastageModalOpen(false);
  };

  const handleExpenseSubmit = (event) => {
    event.preventDefault();
    const amount = Number(expenseAmount || 0);
    if (!expenseTitle.trim() || amount <= 0 || !expenseDate) {
      setFormError(t("reportEntryRequired"));
      return;
    }

    addDailyExpense({
      category: expenseTitle.trim(),
      amount,
      date: expenseDate,
      note: expenseNote,
    });
    showToast(`${t("otherExpenses")}: ${formatBDT(amount)}`);
    setExpenseModalOpen(false);
  };

  const expenseRows = [
    ["rawMaterialCost", totals.rawMaterialCost],
    ["doughKhamirCost", totals.doughCost],
    ["staffSalary", totals.staffSalary],
    ["otherExpenses", totals.otherExpenses],
    ["wastageLoss", totals.wastageLoss],
  ];

  const isProfitable = totals.netProfit >= 0;
  const monthLabel = new Date(`${selectedMonth}-01T00:00:00`).toLocaleDateString(
    language === "bn" ? "bn-BD" : "en-BD",
    { month: "long", year: "numeric" }
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 print:hidden">
        <div>
          <h2 className="text-xl font-bold text-stone-900">
            {t("monthlyProfitLoss")}
          </h2>
          <p className="text-sm text-stone-500 mt-1">{t("navReportsSub")}</p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-xs font-semibold text-stone-600">
            {t("reportMonth")}
            <input
              type="month"
              value={selectedMonth}
              onChange={(event) => setSelectedMonth(event.target.value)}
              className="px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm text-stone-800"
            />
          </label>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2A1A10] text-white text-sm font-semibold hover:bg-stone-800"
          >
            <Printer className="w-4 h-4" />
            {t("printReport")}
          </button>
        </div>
      </div>

      <section className="hidden print:block border-b border-stone-300 pb-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-stone-900">
              {shopProfile?.name}
            </h1>
            <p className="text-sm text-stone-600">{shopProfile?.tagline}</p>
            <p className="text-xs text-stone-600">
              {[shopProfile?.address, shopProfile?.phone].filter(Boolean).join(" · ")}
            </p>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold">{t("monthlyProfitLossPrintTitle")}</p>
            <p className="text-sm text-stone-600">{monthLabel}</p>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-stone-100 bg-stone-50/70">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-amber-700" />
            <div>
              <h2 className="text-base font-bold text-stone-900">
                {t("profitLossReport")}
              </h2>
              <p className="text-xs text-stone-500">{monthLabel}</p>
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-bold ${
              isProfitable
                ? "bg-emerald-100 text-emerald-800"
                : "bg-rose-100 text-rose-800"
            }`}
          >
            {isProfitable ? t("profitStatus") : t("lossStatus")}
          </span>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-emerald-50/70 border border-emerald-200 px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-emerald-800">
                {t("monthlyTotalSales")}
              </p>
              <p className="text-2xl font-bold text-emerald-900 tabular-nums">
                {formatBDT(totals.monthlySales)}
              </p>
            </div>
            <span className="text-xs text-emerald-800">
              {t("reportMonth")}: {monthLabel}
            </span>
          </div>

          <div>
            <h3 className="text-sm font-bold text-stone-800 mb-2">
              {t("expenseBreakdown")}
            </h3>
            <div className="divide-y divide-stone-100 border-y border-stone-100">
              {expenseRows.map(([label, amount]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <span className="text-stone-600">{t(label)}</span>
                  <span className="font-semibold text-stone-900 tabular-nums">
                    {formatBDT(amount)}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between gap-4 py-3 text-sm font-bold">
                <span>{t("total")}</span>
                <span className="tabular-nums">
                  {formatBDT(totals.totalExpenses)}
                </span>
              </div>
            </div>
          </div>

          <div
            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border-2 px-5 py-4 ${
              isProfitable
                ? "bg-emerald-50 border-emerald-300 text-emerald-900"
                : "bg-rose-50 border-rose-300 text-rose-900"
            }`}
          >
            <div className="flex items-center gap-3">
              {isProfitable ? (
                <TrendingUp className="w-7 h-7 shrink-0" />
              ) : (
                <TrendingDown className="w-7 h-7 shrink-0" />
              )}
              <div>
                <p className="text-xs font-semibold">{t("netProfit")}</p>
                <p className="text-2xl font-extrabold tabular-nums">
                  {formatBDT(totals.netProfit)}
                </p>
              </div>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-semibold">{t("profitMargin")}</p>
              <p className="text-lg font-bold tabular-nums">
                {totals.profitMargin.toFixed(1)}%
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="flex flex-wrap gap-2 print:hidden">
        <button
          type="button"
          onClick={openWastageModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          {t("addWastageLoss")}
        </button>
        <button
          type="button"
          onClick={openExpenseModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          {t("addOtherExpense")}
        </button>
      </section>

      <Modal
        isOpen={wastageModalOpen}
        onClose={() => setWastageModalOpen(false)}
        title={t("addWastageLossTitle")}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleWastageSubmit} className="space-y-3">
          <label className="block text-xs font-semibold text-stone-700">
            {t("itemName")}
            <input
              required
              value={itemName}
              onChange={(event) => setItemName(event.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-stone-700">
              {t("quantity")}
              <input
                type="number"
                min="0"
                step="0.01"
                value={wastageQty}
                onChange={(event) => setWastageQty(event.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold text-stone-700">
              {t("lossAmount")}
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={lossAmount}
                onChange={(event) => setLossAmount(event.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </label>
          </div>
          <label className="block text-xs font-semibold text-stone-700">
            {t("expenseDate")}
            <input
              required
              type="date"
              value={wastageDate}
              onChange={(event) => setWastageDate(event.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </label>
          <label className="block text-xs font-semibold text-stone-700">
            {t("noteDetails")}
            <input
              value={wastageNote}
              onChange={(event) => setWastageNote(event.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </label>
          {formError && <p className="text-xs font-medium text-rose-700">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setWastageModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-stone-300 text-sm font-medium"
            >
              {t("cancel")}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-bold"
            >
              {t("saveWastageLoss")}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        title={t("addOtherExpenseTitle")}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleExpenseSubmit} className="space-y-3">
          <label className="block text-xs font-semibold text-stone-700">
            {t("expenseTitle")}
            <select
              required
              value={expenseTitle}
              onChange={(event) => setExpenseTitle(event.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            >
              {EXPENSE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {t(EXPENSE_CATEGORY_LABELS[category])}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-semibold text-stone-700">
            {t("amountBDT")}
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              value={expenseAmount}
              onChange={(event) => setExpenseAmount(event.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </label>
          <label className="block text-xs font-semibold text-stone-700">
            {t("expenseDate")}
            <input
              required
              type="date"
              value={expenseDate}
              onChange={(event) => setExpenseDate(event.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </label>
          <label className="block text-xs font-semibold text-stone-700">
            {t("noteDetails")}
            <input
              value={expenseNote}
              onChange={(event) => setExpenseNote(event.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </label>
          {formError && <p className="text-xs font-medium text-rose-700">{formError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setExpenseModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-stone-300 text-sm font-medium"
            >
              {t("cancel")}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-amber-600 text-white text-sm font-bold"
            >
              {t("saveOtherExpense")}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
