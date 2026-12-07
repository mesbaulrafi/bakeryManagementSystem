import { readDb, writeDb, getRelativeDate } from "../config/db.js";

export const getManpower = async (_req, res) => {
  const db = await readDb();
  res.json({ ok: true, staff: db.staff || [], salarySettlements: db.salarySettlements || [] });
};

export const createStaff = async (req, res) => {
  const { name, phone = "N/A", role = "Baker", shift = "Morning", todayTask = "", dailySalary = 0 } = req.body || {};
  if (!name?.trim()) return res.status(400).json({ ok: false, error: "Staff name is required." });
  const db = await readDb();
  const newStaff = {
    id: `staff-${Date.now()}`,
    name: name.trim(),
    phone: phone.trim(),
    role: role.trim(),
    shift: shift.trim(),
    todayTask: todayTask.trim(),
    dailySalary: Math.max(0, Number(dailySalary || 0)),
    weeklyAttendance: { sat: true, sun: true, mon: true, tue: true, wed: true, thu: true, fri: false },
    advancesLast7Days: [],
  };
  await writeDb({ ...db, staff: [...(db.staff || []), newStaff] });
  res.status(201).json({ ok: true, staff: newStaff });
};

export const updateStaff = async (req, res) => {
  const { id } = req.params;
  const { name, phone, role, shift, todayTask, dailySalary } = req.body || {};
  const db = await readDb();
  let updated = null;
  const staff = (db.staff || []).map((w) => {
    if (w.id !== id) return w;
    updated = {
      ...w,
      ...(name !== undefined ? { name: name.trim() } : {}),
      ...(phone !== undefined ? { phone: phone.trim() } : {}),
      ...(role !== undefined ? { role: role.trim() } : {}),
      ...(shift !== undefined ? { shift: shift.trim() } : {}),
      ...(todayTask !== undefined ? { todayTask: todayTask.trim() } : {}),
      ...(dailySalary !== undefined ? { dailySalary: Math.max(0, Number(dailySalary)) } : {}),
    };
    return updated;
  });
  if (!updated) return res.status(404).json({ ok: false, error: "Staff member not found." });
  await writeDb({ ...db, staff });
  res.json({ ok: true, staff: updated });
};

export const deleteStaff = async (req, res) => {
  const { id } = req.params;
  const db = await readDb();
  const staff = (db.staff || []).filter((w) => w.id !== id);
  await writeDb({ ...db, staff });
  res.json({ ok: true, id });
};

export const toggleAttendance = async (req, res) => {
  const { id } = req.params;
  const { day } = req.body || {};
  if (!day || day === "fri") {
    return res.status(400).json({ ok: false, error: "Valid working day (sat-thu) required." });
  }
  const db = await readDb();
  let updated = null;
  const staff = (db.staff || []).map((w) => {
    if (w.id !== id) return w;
    const att = w.weeklyAttendance || {
      sat: false,
      sun: false,
      mon: false,
      tue: false,
      wed: false,
      thu: false,
      fri: false,
    };
    updated = {
      ...w,
      weeklyAttendance: { ...att, [day]: !att[day], fri: false },
    };
    return updated;
  });
  if (!updated) return res.status(404).json({ ok: false, error: "Staff member not found." });
  await writeDb({ ...db, staff });
  res.json({ ok: true, staff: updated });
};

export const giveAdvance = async (req, res) => {
  const { staffId, amount, date, note } = req.body || {};
  const amt = Number(amount || 0);
  if (!staffId || amt <= 0) {
    return res.status(400).json({ ok: false, error: "Valid staffId and amount > 0 required." });
  }
  const db = await readDb();
  let updated = null;
  const newAdv = {
    id: `adv-${Date.now()}`,
    amount: amt,
    date: date || getRelativeDate(0),
    note: note?.trim() || "Cash advance",
  };
  const staff = (db.staff || []).map((w) => {
    if (w.id !== staffId) return w;
    updated = { ...w, advancesLast7Days: [newAdv, ...(w.advancesLast7Days || [])] };
    return updated;
  });
  if (!updated) return res.status(404).json({ ok: false, error: "Staff member not found." });
  await writeDb({ ...db, staff });
  res.status(201).json({ ok: true, staff: updated, advance: newAdv });
};

export const settleWeek = async (req, res) => {
  const { staffId } = req.body || {};
  const db = await readDb();
  const workingDays = ["sat", "sun", "mon", "tue", "wed", "thu"];
  const newSettlements = [];

  const staff = (db.staff || []).map((w) => {
    if (staffId && w.id !== staffId) return w;
    const att = w.weeklyAttendance || {};
    const presentDays = workingDays.reduce((c, d) => c + (att[d] === true ? 1 : 0), 0);
    const advancesTotal = (w.advancesLast7Days || []).reduce((s, a) => s + Number(a.amount || 0), 0);
    const gross = presentDays * Number(w.dailySalary || 0);
    const netPayable = gross - advancesTotal;

    newSettlements.push({
      id: `settle-${Date.now()}-${w.id}`,
      staffId: w.id,
      staffName: w.name,
      presentDays,
      grossSalary: gross,
      advancesDeducted: advancesTotal,
      netPayable,
      date: getRelativeDate(0),
    });

    return {
      ...w,
      advancesLast7Days: [],
      weeklyAttendance: { sat: false, sun: false, mon: false, tue: false, wed: false, thu: false, fri: false },
    };
  });

  const salarySettlements = [...newSettlements, ...(db.salarySettlements || [])];
  await writeDb({ ...db, staff, salarySettlements });
  res.json({ ok: true, settlements: newSettlements, staff, salarySettlements });
};
