"use client";

import { useState } from "react";
import {
  Users,
  UserCheck,
  Wallet,
  UserPlus,
  Clock,
  CheckCircle2,
  XCircle,
  Pencil,
  Check,
  HandCoins,
  CalendarDays,
  Trash2,
  X,
  BadgeCheck,
} from "lucide-react";
import {
  useBakeryStore,
  formatBDT,
  getStaff7DayAdvanceTotal,
  getStaffPresentDays,
  isWithinLast7Days,
} from "@/store/useBakeryStore";
import { SHIFTS, STAFF_ROLES, getRelativeDate } from "@/data/bakeryMockData";
import { getTranslator } from "@/data/translations";
import Modal from "@/components/Modal";

export default function ManpowerPage() {
  const staff = useBakeryStore((s) => s.staff);
  const toggleStaffAttendance = useBakeryStore((s) => s.toggleStaffAttendance);
  const updateStaffShift = useBakeryStore((s) => s.updateStaffShift);
  const updateStaffTask = useBakeryStore((s) => s.updateStaffTask);
  const addStaffMember = useBakeryStore((s) => s.addStaffMember);
  const updateStaffMember = useBakeryStore((s) => s.updateStaffMember);
  const deleteStaffMember = useBakeryStore((s) => s.deleteStaffMember);
  const giveStaffAdvance = useBakeryStore((s) => s.giveStaffAdvance);
  const deleteStaffAdvance = useBakeryStore((s) => s.deleteStaffAdvance);
  const settleStaffWeeklySalary = useBakeryStore(
    (s) => s.settleStaffWeeklySalary
  );
  const salarySettlements = useBakeryStore((s) => s.salarySettlements) || [];
  const showToast = useBakeryStore((s) => s.showToast);
  const language = useBakeryStore((s) => s.language) || "en";
  const t = getTranslator(language);

  const [activeTab, setActiveTab] = useState("shifts");

  // Inline Task Editing
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [taskDraft, setTaskDraft] = useState("");

  // Add / Edit Worker Modal
  const [addWorkerOpen, setAddWorkerOpen] = useState(false);
  const [editingWorkerId, setEditingWorkerId] = useState(null);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newRole, setNewRole] = useState(STAFF_ROLES[0]);
  const [newShift, setNewShift] = useState(SHIFTS[0]);
  const [newTask, setNewTask] = useState("");
  const [newSalary, setNewSalary] = useState("650");
  const [workerError, setWorkerError] = useState("");

  // Give Advance Modal
  const [advanceWorker, setAdvanceWorker] = useState(null);
  const [advAmount, setAdvAmount] = useState("");
  const [advDate, setAdvDate] = useState(getRelativeDate(0));
  const [advNote, setAdvNote] = useState("");
  const [advError, setAdvError] = useState("");

  const totalActiveStaff = staff.length;
  const presentTodayCount = staff.filter((w) => w.presentToday).length;
  const totalNetWeeklyPayroll = staff.reduce((sum, w) => {
    const gross = Number(w.dailySalary || 0) * getStaffPresentDays(w);
    const adv = getStaff7DayAdvanceTotal(w);
    return sum + (gross - adv);
  }, 0);

  const startEditTask = (worker) => {
    setEditingTaskId(worker.id);
    setTaskDraft(worker.todayTask);
  };

  const saveEditTask = (workerId) => {
    if (taskDraft.trim()) {
      updateStaffTask(workerId, taskDraft.trim());
      showToast("Updated worker's daily task.");
    }
    setEditingTaskId(null);
  };

  const openAddWorkerModal = () => {
    setEditingWorkerId(null);
    setNewName("");
    setNewPhone("");
    setNewRole(STAFF_ROLES[0]);
    setNewShift(SHIFTS[0]);
    setNewTask("");
    setNewSalary("650");
    setWorkerError("");
    setAddWorkerOpen(true);
  };

  const openEditWorkerModal = (worker) => {
    setEditingWorkerId(worker.id);
    setNewName(worker.name);
    setNewPhone(worker.phone === "N/A" ? "" : worker.phone);
    setNewRole(worker.role);
    setNewShift(worker.shift);
    setNewTask(worker.todayTask);
    setNewSalary(String(worker.dailySalary));
    setWorkerError("");
    setAddWorkerOpen(true);
  };

  const handleAddWorkerSubmit = (e) => {
    e.preventDefault();
    if (!newName.trim()) {
      setWorkerError("Worker name is required.");
      return;
    }
    if (Number(newSalary) <= 0) {
      setWorkerError("Daily salary must be greater than 0.");
      return;
    }
    if (editingWorkerId) {
      updateStaffMember(editingWorkerId, {
        name: newName,
        phone: newPhone,
        role: newRole,
        dailySalary: Number(newSalary),
      });
      showToast(`Updated ${newName.trim()}'s profile.`);
    } else {
      addStaffMember({
        name: newName,
        phone: newPhone,
        role: newRole,
        shift: newShift,
        todayTask: newTask,
        dailySalary: Number(newSalary),
      });
      showToast(`Added ${newName.trim()} to staff.`);
    }
    setEditingWorkerId(null);
    setNewName("");
    setNewPhone("");
    setNewRole(STAFF_ROLES[0]);
    setNewShift(SHIFTS[0]);
    setNewTask("");
    setNewSalary("650");
    setWorkerError("");
    setAddWorkerOpen(false);
  };

  const openAdvanceModal = (worker) => {
    setAdvanceWorker(worker);
    setAdvAmount("");
    setAdvDate(getRelativeDate(0));
    setAdvNote("");
    setAdvError("");
  };

  const handleAdvanceSubmit = (e) => {
    e.preventDefault();
    if (!advanceWorker) return;
    const amt = Number(advAmount || 0);
    if (amt <= 0) {
      setAdvError("Enter a valid advance amount greater than ৳0.");
      return;
    }
    giveStaffAdvance(advanceWorker.id, {
      amount: amt,
      date: advDate,
      note: advNote,
    });
    showToast(`Recorded ${formatBDT(amt)} advance for ${advanceWorker.name}.`);
    setAdvanceWorker(null);
  };

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-stone-500">
              {t("totalActiveStaff")}
            </p>
            <p className="text-2xl font-bold text-stone-900 mt-1 tabular-nums">
              {totalActiveStaff}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-stone-500">{t("presentToday")}</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
              {presentTodayCount}{" "}
              <span className="text-sm font-medium text-stone-400">
                / {totalActiveStaff}
              </span>
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-amber-50/70 rounded-2xl border border-amber-200 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-900">
              {t("totalNetWeeklyPayroll")}
            </p>
            <p className="text-2xl font-bold text-stone-900 mt-1 tabular-nums">
              {formatBDT(totalNetWeeklyPayroll)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-stone-950 flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
      </section>

      {/* Tabs & Primary Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="inline-flex p-1 rounded-xl bg-stone-200/70">
          <button
            type="button"
            onClick={() => setActiveTab("shifts")}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              activeTab === "shifts"
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            {t("dutyShiftsTab")}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("advances")}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              activeTab === "advances"
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            {t("salaryAdvanceTab")}
          </button>
        </div>

        <button
          type="button"
          onClick={openAddWorkerModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2A1A10] hover:bg-stone-800 text-white text-xs sm:text-sm font-semibold transition-colors"
        >
          <UserPlus className="w-4 h-4" />
          {t("addWorker")}
        </button>
      </div>

      {/* Tab 1: Duty Shifts & Tasks */}
      {activeTab === "shifts" && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {staff.map((worker) => {
            const isEditing = editingTaskId === worker.id;
            return (
              <div
                key={worker.id}
                className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-xs space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-stone-900">
                        {worker.name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-100 text-amber-900">
                        {worker.role}
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {worker.phone} · {t("dailyRate")}:{" "}
                      <strong className="text-stone-800">
                        {formatBDT(worker.dailySalary)}
                      </strong>
                    </p>
                  </div>

                  {/* Attendance Toggle & Edit/Delete */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditWorkerModal(worker)}
                      className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 print:hidden"
                      aria-label="Edit worker"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteStaffMember(worker.id);
                        showToast(`Removed ${worker.name} from staff.`);
                      }}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 print:hidden"
                      aria-label="Remove worker"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 7-Day Attendance Grid */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                      {t("attendanceWeek")}
                    </p>
                    <p className="text-xs font-bold text-emerald-700">
                      {t("present")}: {getStaffPresentDays(worker)}/6
                    </p>
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {[
                      ["sat", "daySat"],
                      ["sun", "daySun"],
                      ["mon", "dayMon"],
                      ["tue", "dayTue"],
                      ["wed", "dayWed"],
                      ["thu", "dayThu"],
                      ["fri", "dayFri"],
                    ].map(([day, labelKey]) => {
                      if (day === "fri") {
                        return (
                          <div key={day} className="text-center">
                            <p className="text-[10px] font-bold text-stone-500 mb-1">
                              {t(labelKey)}
                            </p>
                            <button
                              type="button"
                              disabled
                              className="w-full py-1.5 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200 cursor-not-allowed"
                              title={t("fridayOffDay")}
                            >
                              {t("offDay")}
                            </button>
                          </div>
                        );
                      }
                      const isPresent = worker.weeklyAttendance?.[day] === true;
                      return (
                        <div key={day} className="text-center">
                          <p className="text-[10px] font-bold text-stone-500 mb-1">
                            {t(labelKey)}
                          </p>
                          <button
                            type="button"
                            onClick={() => toggleStaffAttendance(worker.id, day)}
                            className={`w-full py-1.5 rounded-lg text-[10px] font-bold border transition-colors ${
                              isPresent
                                ? "bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100"
                                : "bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100"
                            }`}
                            aria-label={`${t(labelKey)}: ${isPresent ? "P" : "A"}`}
                          >
                            {isPresent ? "P" : "A"}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Shift Selector */}
                <div>
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    <Clock className="w-3.5 h-3.5" /> {t("assignedDutyShift")}
                  </label>
                  <select
                    value={worker.shift}
                    onChange={(e) => updateStaffShift(worker.id, e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs sm:text-sm font-medium text-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {SHIFTS.map((shiftOption) => (
                      <option key={shiftOption} value={shiftOption}>
                        {shiftOption}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Inline Editable Today's Task */}
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 mb-1">
                    {t("todaysAssignedTask")}
                  </label>
                  {isEditing ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={taskDraft}
                        onChange={(e) => setTaskDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveEditTask(worker.id);
                          if (e.key === "Escape") setEditingTaskId(null);
                        }}
                        autoFocus
                        className="flex-1 px-3 py-1.5 rounded-xl border border-amber-400 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                      <button
                        type="button"
                        onClick={() => saveEditTask(worker.id)}
                        className="p-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
                        aria-label="Save task"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50/40 border border-stone-200">
                      <span className="text-sm font-medium text-stone-800">
                        {worker.todayTask}
                      </span>
                      <button
                        type="button"
                        onClick={() => startEditTask(worker)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-900 shrink-0 print:hidden"
                      >
                        <Pencil className="w-3.5 h-3.5" /> {t("edit")}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Recent Weekly Salary Settlements */}
          {salarySettlements.length > 0 && (
            <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-stone-100 bg-emerald-50/40">
                <h2 className="text-sm font-bold text-stone-900">
                  {t("recentSettlements")}
                </h2>
                <p className="text-xs text-stone-500">
                  {t("completedPayouts")}
                </p>
              </div>
              <div className="divide-y divide-stone-100">
                {salarySettlements.slice(0, 10).map((s) => (
                  <div
                    key={s.id}
                    className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="text-sm font-bold text-stone-900">
                        {s.staffName}{" "}
                        <span className="text-xs font-normal text-stone-500">
                          ({s.role})
                        </span>
                      </p>
                      <p className="text-stone-500">
                        {s.date} · {s.presentDays} days · Gross{" "}
                        {formatBDT(s.grossEarned)} − Advance{" "}
                        {formatBDT(s.advanceDeducted)}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-emerald-700 tabular-nums shrink-0">
                      Net Paid: {formatBDT(s.netPaid)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Tab 2: Salary & 7-Day Advance Ledger */}
      {activeTab === "advances" && (
        <section className="space-y-4">
          {staff.map((worker) => {
            const recentAdvances = (worker.advancesLast7Days || []).filter(
              (adv) => isWithinLast7Days(adv.date)
            );
            const advanceTotal = getStaff7DayAdvanceTotal(worker);
            const presentDays = getStaffPresentDays(worker);
            const grossEarned =
              Number(worker.dailySalary || 0) *
              presentDays;
            const netPayable = grossEarned - advanceTotal;

            return (
              <div
                key={worker.id}
                className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden"
              >
                <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-100">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-stone-900">
                        {worker.name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-stone-100 text-stone-700">
                        {worker.role}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 mt-1.5">
                      <span>
                        {t("dailySalaryLabel")}:{" "}
                        <strong className="text-stone-800">
                          {formatBDT(worker.dailySalary)}
                        </strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        {t("presentLast7Days")}:
                        <strong className="text-stone-900 tabular-nums">
                          {presentDays}/6 {t("workingDaysSix")}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {/* Weekly Settlement Numbers */}
                  <div className="grid grid-cols-3 gap-2 sm:gap-4 items-center">
                    <div className="px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-center">
                      <p className="text-[11px] text-stone-500">
                        {t("grossEarned7d")}
                      </p>
                      <p className="text-sm sm:text-base font-bold text-stone-900 tabular-nums">
                        {formatBDT(grossEarned)}
                      </p>
                    </div>
                    <div className="px-3 py-2 rounded-xl bg-rose-50/70 border border-rose-200 text-center">
                      <p className="text-[11px] text-rose-700">
                        {t("advance7d")}
                      </p>
                      <p className="text-sm sm:text-base font-bold text-rose-700 tabular-nums">
                        {formatBDT(advanceTotal)}
                      </p>
                    </div>
                    <div className="px-3 py-2 rounded-xl bg-emerald-50/80 border border-emerald-200 text-center">
                      <p className="text-[11px] text-emerald-800">
                        {t("netPayable")}
                      </p>
                      <p
                        className={`text-sm sm:text-base font-bold tabular-nums ${
                          netPayable < 0 ? "text-rose-700" : "text-emerald-800"
                        }`}
                      >
                        {formatBDT(netPayable)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Itemized 7-Day Advances List + Give Advance Action */}
                <div className="px-4 sm:px-5 py-3.5 bg-stone-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex-1 space-y-1.5">
                    <p className="text-xs font-semibold text-stone-600 flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5 text-amber-700" />
                      {t("itemizedAdvances")}
                    </p>
                    {recentAdvances.length === 0 ? (
                      <p className="text-xs text-stone-400 italic">
                        {t("noAdvancesLast7d")}
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {recentAdvances.map((adv) => (
                          <div
                            key={adv.id}
                            className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-xs"
                          >
                            <span className="text-stone-400">{adv.date}</span>
                            <span className="font-bold text-rose-700 tabular-nums">
                              {formatBDT(adv.amount)}
                            </span>
                            <span className="text-stone-600">· {adv.note}</span>
                            <button
                              type="button"
                              onClick={() => {
                                deleteStaffAdvance(worker.id, adv.id);
                                showToast(
                                  `Removed ${formatBDT(adv.amount)} advance entry.`
                                );
                              }}
                              className="text-stone-400 hover:text-rose-600 print:hidden"
                              aria-label="Delete advance"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
                    <button
                      type="button"
                      onClick={() => openAdvanceModal(worker)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors"
                    >
                      <HandCoins className="w-3.5 h-3.5" />{t("giveAdvance")}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = settleStaffWeeklySalary(worker.id);
                        if (res) {
                          showToast(
                            `Settled ${worker.name}: Net Paid ${formatBDT(res.netPaid)}.`
                          );
                        }
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors"
                    >
                      <BadgeCheck className="w-3.5 h-3.5" /> {t("settleWeek")}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Recent Weekly Salary Settlements */}
          {salarySettlements.length > 0 && (
            <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
              <div className="px-5 py-4 border-b border-stone-100 bg-emerald-50/40">
                <h2 className="text-sm font-bold text-stone-900">
                  {t("recentSettlements")}
                </h2>
                <p className="text-xs text-stone-500">
                  {t("completedPayouts")}
                </p>
              </div>
              <div className="divide-y divide-stone-100">
                {salarySettlements.slice(0, 10).map((s) => (
                  <div
                    key={s.id}
                    className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="text-sm font-bold text-stone-900">
                        {s.staffName}{" "}
                        <span className="text-xs font-normal text-stone-500">
                          ({s.role})
                        </span>
                      </p>
                      <p className="text-stone-500">
                        {s.date} · {s.presentDays} days · Gross{" "}
                        {formatBDT(s.grossEarned)} − Advance{" "}
                        {formatBDT(s.advanceDeducted)}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-emerald-700 tabular-nums shrink-0">
                      Net Paid: {formatBDT(s.netPaid)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Add / Edit Worker Modal */}
      <Modal
        isOpen={addWorkerOpen}
        onClose={() => setAddWorkerOpen(false)}
        title={editingWorkerId ? t("editWorkerTitle") : t("addWorkerTitle")}
        subtitle={t("workerModalSub")}
      >
        <form onSubmit={handleAddWorkerSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Worker Name *
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Md. Jahangir Alam"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="017XX-XXXXXX"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Role
              </label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
              >
                {STAFF_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Daily Salary (৳) *
              </label>
              <input
                type="number"
                min="1"
                value={newSalary}
                onChange={(e) => setNewSalary(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Duty Shift
            </label>
            <select
              value={newShift}
              onChange={(e) => setNewShift(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
            >
              {SHIFTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Today&apos;s Task
            </label>
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder="e.g., Ruti Dough & Tray Greasing"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>

          {workerError && (
            <p className="text-xs text-rose-700 font-medium">{workerError}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddWorkerOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-300 text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-sm font-bold bg-[#2A1A10] text-white hover:bg-stone-800"
            >
              {editingWorkerId ? "Save Changes" : "Add Worker"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Give Advance Modal */}
      <Modal
        isOpen={Boolean(advanceWorker)}
        onClose={() => setAdvanceWorker(null)}
        title={t("giveAdvanceTitle")}
        subtitle={
          advanceWorker
            ? `${advanceWorker.name} (${advanceWorker.role})`
            : ""
        }
        maxWidth="max-w-md"
      >
        {advanceWorker && (
          <form onSubmit={handleAdvanceSubmit} className="space-y-4">
            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 flex items-center justify-between text-xs">
              <span className="text-stone-600">Current 7-Day Advance Total</span>
              <span className="font-bold text-rose-700 tabular-nums">
                {formatBDT(getStaff7DayAdvanceTotal(advanceWorker))}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Advance Amount (৳) *
                </label>
                <input
                  type="number"
                  min="1"
                  value={advAmount}
                  onChange={(e) => {
                    setAdvAmount(e.target.value);
                    setAdvError("");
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
                  value={advDate}
                  onChange={(e) => setAdvDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Reason / Note
              </label>
              <input
                type="text"
                value={advNote}
                onChange={(e) => setAdvNote(e.target.value)}
                placeholder="e.g., Bazar kharcha, Rickshaw fare, bKash home"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>

            {advError && (
              <p className="text-xs text-rose-700 font-medium">{advError}</p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdvanceWorker(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-300 text-stone-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-sm font-bold bg-amber-600 text-white hover:bg-amber-700"
              >
                Save Advance
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
