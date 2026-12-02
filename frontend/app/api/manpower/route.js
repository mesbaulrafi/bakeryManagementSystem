import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getRelativeDate } from "@/data/bakeryMockData";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({
    ok: true,
    staff: db.staff || [],
    salarySettlements: db.salarySettlements || [],
  });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { action } = body || {};
    const db = await readDb();

    if (action === "addWorker") {
      const { name, phone, role, shift, todayTask, dailySalary } = body;
      if (!name?.trim()) {
        return NextResponse.json(
          { ok: false, error: "Worker name is required." },
          { status: 400 }
        );
      }
      const newWorker = {
        id: `st-${Date.now()}`,
        name: name.trim(),
        phone: phone?.trim() || "N/A",
        role,
        shift,
        todayTask: todayTask?.trim() || "General Bakery Duty",
        presentToday: true,
        dailySalary: Number(dailySalary || 0),
        presentDaysLast7: 1,
        advancesLast7Days: [],
      };
      await writeDb({ ...db, staff: [...(db.staff || []), newWorker] });
      return NextResponse.json({ ok: true, worker: newWorker }, { status: 201 });
    }

    if (action === "giveAdvance") {
      const { staffId, amount, date, note } = body;
      const amt = Number(amount || 0);
      if (!staffId || amt <= 0) {
        return NextResponse.json(
          { ok: false, error: "Valid staffId and amount > 0 required." },
          { status: 400 }
        );
      }
      const adv = {
        id: `adv-${Date.now()}`,
        date: date || getRelativeDate(0),
        amount: amt,
        note: note?.trim() || "Cash advance",
      };
      const staff = (db.staff || []).map((w) =>
        w.id === staffId
          ? { ...w, advancesLast7Days: [adv, ...(w.advancesLast7Days || [])] }
          : w
      );
      await writeDb({ ...db, staff });
      return NextResponse.json({ ok: true, advance: adv });
    }

    return NextResponse.json(
      { ok: false, error: "Invalid manpower action." },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Server error" },
      { status: 500 }
    );
  }
}
