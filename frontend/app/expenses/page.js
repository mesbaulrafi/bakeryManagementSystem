"use client";

import { useState, useMemo } from "react";
import {
  Plus,
  Trash2,
  WalletCards,
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
} from "lucide-react";
import {
  useBakeryStore,
  formatBDT,
  getCashReceivedForDate,
} from "@/store/useBakeryStore";
import { EXPENSE_CATEGORIES, getRelativeDate } from "@/data/bakeryMockData";
import { getTranslator } from "@/data/translations";
import Modal from "@/components/Modal";

export default function ExpensesPage() {
  const sales = useBakeryStore((s) => s.sales);
  const materialLogs = useBakeryStore((s) => s.materialLogs);
  const staff = useBakeryStore((s) => s.staff);
  const dailyExpenses = useBakeryStore((s) => s.dailyExpenses) || [];
  const addDailyExpense = useBakeryStore((s) => s.addDailyExpense);
  const deleteDailyExpense = useBakeryStore((s) => s.deleteDailyExpense);
  const showToast = useBakeryStore((s) => s.showToast);
  const language = useBakeryStore((s) => s.language) || "en";
  const t = getTranslator(language);

  const [categoryFilter, setCategoryFilter] = useState("All");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [expCategory, setExpCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [expAmount, setExpAmount] = useState("");
  const [expDate, setExpDate] = useState(getRelativeDate(0));
  const [expNote, setExpNote] = useState("");
  const [expError, setExpError] = useState("");

  const today = getRelativeDate(0);

  const todaysCashIn = getCashReceivedForDate(sales, today);
  const todaysMaterialPurchase = materialLogs
    .filter((l) => l.type === "IN" && l.date === today)
    .reduce((sum, l) => sum + Number(l.cost || 0), 0);
  const todaysOtherExpense = dailyExpenses
    .filter((e) => e.date === today)
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const todaysStaffAdvances = staff.reduce((sum, w) => {
    const todayAdv = (w.advancesLast7Days || [])
      .filter((a) => a.date === today)
      .reduce((aSum, a) => aSum + Number(a.amount || 0), 0);
    return sum + todayAdv;
  }, 0);

  const todaysTotalOut =
    todaysMaterialPurchase + todaysOtherExpense + todaysStaffAdvances;
  const netCashInHand = todaysCashIn - todaysTotalOut;

  const filteredExpenses = useMemo(() => {
    if (categoryFilter === "All") return dailyExpenses;
    return dailyExpenses.filter((e) => e.category === categoryFilter);
  }, [dailyExpenses, categoryFilter]);

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const amt = Number(expAmount || 0);
    if (amt <= 0) {
      setExpError("Enter a valid expense amount greater than ৳0.");
      return;
    }
    addDailyExpense({
      category: expCategory,
      amount: amt,
      date: expDate,
      note: expNote,
    });
    showToast(`Recorded ${formatBDT(amt)} expense (${expCategory}).`);
    setExpAmount("");
    setExpNote("");
    setExpDate(getRelativeDate(0));
    setExpError("");
    setAddModalOpen(false);
  };

  const handleDelete = (exp) => {
    deleteDailyExpense(exp.id);
    showToast(`Removed expense (${formatBDT(exp.amount)}).`);
  };

  return (
    <div className="space-y-6">
      {/* Today's Cashbook Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-800">
              {t("todaysCashIn")}
            </span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-xl font-bold text-emerald-900 mt-1 tabular-nums">
            {formatBDT(todaysCashIn)}
          </p>
          <p className="text-[11px] text-emerald-700/80 mt-0.5">
            {t("salesPlusBakiToday")}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">
              {t("rawMaterialToday")}
            </span>
            <ArrowUpRight className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-xl font-bold text-stone-900 mt-1 tabular-nums">
            {formatBDT(todaysMaterialPurchase)}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">{t("stockInPurchases")}</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">
              {t("otherExpensesToday")}
            </span>
            <WalletCards className="w-4 h-4 text-amber-700" />
          </div>
          <p className="text-xl font-bold text-stone-900 mt-1 tabular-nums">
            {formatBDT(todaysOtherExpense)}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">
            {t("gasFuelNasta")}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-stone-500">
              {t("staffAdvancesToday")}
            </span>
            <ArrowUpRight className="w-4 h-4 text-violet-600" />
          </div>
          <p className="text-xl font-bold text-stone-900 mt-1 tabular-nums">
            {formatBDT(todaysStaffAdvances)}
          </p>
          <p className="text-[11px] text-stone-500 mt-0.5">{t("kharchaToday")}</p>
        </div>

        <div
          className={`rounded-2xl border p-4 ${
            netCashInHand >= 0
              ? "bg-amber-50/80 border-amber-300"
              : "bg-rose-50/80 border-rose-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-800">
              {t("netCashInHand")}
            </span>
            <Landmark className="w-4 h-4 text-amber-800" />
          </div>
          <p
            className={`text-xl font-bold mt-1 tabular-nums ${
              netCashInHand >= 0 ? "text-stone-900" : "text-rose-700"
            }`}
          >
            {formatBDT(netCashInHand)}
          </p>
          <p className="text-[11px] text-stone-600 mt-0.5">
            {t("cashInMinusOut")}
          </p>
        </div>
      </section>

      {/* Filter & Add Expense Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-1.5">
          {["All", ...EXPENSE_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                categoryFilter === cat
                  ? "bg-[#2A1A10] text-white"
                  : "bg-white border border-stone-200 text-stone-600 hover:bg-stone-100"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-bold transition-colors"
        >
          <Plus className="w-4 h-4" /> {t("addDailyExpense")}
        </button>
      </div>

      {/* Expense Ledger */}
      <section className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100">
          <h2 className="text-sm font-bold text-stone-900">
            {t("dailyOtherExpensesLedger")}
          </h2>
          <p className="text-xs text-stone-500">
            {t("dailyOtherExpensesSub")}
          </p>
        </div>

        {filteredExpenses.length === 0 ? (
          <div className="p-10 text-center text-sm text-stone-500">
            {t("noExpensesFound")}
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {filteredExpenses.map((exp) => (
              <div
                key={exp.id}
                className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-amber-50/30"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-100 text-amber-900">
                      {exp.category}
                    </span>
                    <span className="text-xs text-stone-400">{exp.date}</span>
                  </div>
                  <p className="text-sm font-medium text-stone-800 mt-1">
                    {exp.note}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-base font-bold text-rose-700 tabular-nums">
                    -{formatBDT(exp.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(exp)}
                    className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 print:hidden"
                    aria-label="Delete expense"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add Daily Expense Modal */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={`+ ${t("addDailyExpense")}`}
        subtitle="Record gas, fuel, nasta, rent, or other bakery overhead."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Expense Category
            </label>
            <select
              value={expCategory}
              onChange={(e) => setExpCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
            >
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Amount (৳) *
              </label>
              <input
                type="number"
                min="1"
                value={expAmount}
                onChange={(e) => {
                  setExpAmount(e.target.value);
                  setExpError("");
                }}
                placeholder="e.g., 500"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Date
              </label>
              <input
                type="date"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Note / Details
            </label>
            <input
              type="text"
              value={expNote}
              onChange={(e) => setExpNote(e.target.value)}
              placeholder="e.g., Gas cylinder, Van petrol, Afternoon tea"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>

          {expError && (
            <p className="text-xs text-rose-700 font-medium">{expError}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-300 text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-sm font-bold bg-amber-600 text-white hover:bg-amber-700"
            >
              Save Expense
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
