import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({ ok: true, shops: db.shops || [] });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { shopName, proprietorName, phone, area } = body || {};
    if (!shopName?.trim()) {
      return NextResponse.json(
        { ok: false, error: "Shop name is required." },
        { status: 400 }
      );
    }

    const db = await readDb();
    const newShop = {
      id: `shop-${Date.now()}`,
      shopName: shopName.trim(),
      proprietorName: proprietorName?.trim() || "",
      phone: phone?.trim() || "N/A",
      area: area?.trim() || "",
    };

    await writeDb({ ...db, shops: [...(db.shops || []), newShop] });
    return NextResponse.json({ ok: true, shop: newShop }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Server error" },
      { status: 500 }
    );
  }
}
