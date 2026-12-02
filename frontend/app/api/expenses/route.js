import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getRelativeDate } from "@/data/bakeryMockData";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({ ok: true, dailyExpenses: db.dailyExpenses || [] });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { category, amount, date, note } = body || {};
    const amt = Number(amount || 0);
    if (amt <= 0) {
      return NextResponse.json(
        { ok: false, error: "Amount must be greater than 0." },
        { status: 400 }
      );
    }

    const db = await readDb();
    const newExp = {
      id: `exp-${Date.now()}`,
      category: category || "Packaging & Misc",
      amount: amt,
      date: date || getRelativeDate(0),
      note: note?.trim() || "Daily expense",
    };

    await writeDb({
      ...db,
      dailyExpenses: [newExp, ...(db.dailyExpenses || [])],
    });
    return NextResponse.json({ ok: true, expense: newExp }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json(
        { ok: false, error: "Expense id required." },
        { status: 400 }
      );
    }
    const db = await readDb();
    const dailyExpenses = (db.dailyExpenses || []).filter((e) => e.id !== id);
    await writeDb({ ...db, dailyExpenses });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Server error" },
      { status: 500 }
    );
  }
}
