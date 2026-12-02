import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getRelativeDate } from "@/data/bakeryMockData";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({
    ok: true,
    rawMaterials: db.rawMaterials || [],
    materialLogs: db.materialLogs || [],
    products: db.products || [],
    productionLogs: db.productionLogs || [],
    wastageLogs: db.wastageLogs || [],
  });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { action } = body || {};
    const db = await readDb();

    if (action === "stockIn") {
      const { materialId, quantity, cost, date, note } = body;
      const qty = Number(quantity || 0);
      const totalCost = Number(cost || 0);
      const mat = (db.rawMaterials || []).find((m) => m.id === materialId);
      if (!mat || qty <= 0) {
        return NextResponse.json(
          { ok: false, error: "Valid material and quantity > 0 required." },
          { status: 400 }
        );
      }
      const log = {
        id: `ml-${Date.now()}`,
        materialId: mat.id,
        materialName: mat.name,
        type: "IN",
        quantity: qty,
        unit: mat.unit,
        cost: totalCost,
        date: date || getRelativeDate(0),
        note: note?.trim() || "Raw material purchase",
      };
      const rawMaterials = db.rawMaterials.map((m) =>
        m.id === materialId
          ? {
              ...m,
              currentStock: Number((m.currentStock + qty).toFixed(2)),
              unitPrice:
                qty > 0 && totalCost > 0
                  ? Math.round(totalCost / qty)
                  : m.unitPrice,
            }
          : m
      );
      await writeDb({
        ...db,
        rawMaterials,
        materialLogs: [log, ...(db.materialLogs || [])],
      });
      return NextResponse.json({ ok: true, log });
    }

    if (action === "stockOut") {
      const { materialId, quantity, date, note } = body;
      const qty = Number(quantity || 0);
      const mat = (db.rawMaterials || []).find((m) => m.id === materialId);
      if (!mat || qty <= 0 || qty > mat.currentStock) {
        return NextResponse.json(
          { ok: false, error: "Invalid or insufficient stock." },
          { status: 400 }
        );
      }
      const log = {
        id: `ml-${Date.now()}`,
        materialId: mat.id,
        materialName: mat.name,
        type: "OUT",
        quantity: qty,
        unit: mat.unit,
        cost: 0,
        date: date || getRelativeDate(0),
        note: note?.trim() || "Kitchen production usage",
      };
      const rawMaterials = db.rawMaterials.map((m) =>
        m.id === materialId
          ? { ...m, currentStock: Math.max(0, Number((m.currentStock - qty).toFixed(2))) }
          : m
      );
      await writeDb({
        ...db,
        rawMaterials,
        materialLogs: [log, ...(db.materialLogs || [])],
      });
      return NextResponse.json({ ok: true, log });
    }

    if (action === "production") {
      const { productId, quantity, date, note } = body;
      const qty = Number(quantity || 0);
      const prod = (db.products || []).find((p) => p.id === productId);
      if (!prod || qty <= 0) {
        return NextResponse.json(
          { ok: false, error: "Valid product and quantity > 0 required." },
          { status: 400 }
        );
      }
      const log = {
        id: `pl-${Date.now()}`,
        productId: prod.id,
        productName: prod.name,
        quantity: qty,
        unit: prod.unit || "pcs",
        date: date || getRelativeDate(0),
        note: note?.trim() || "Daily baked batch",
      };
      const products = db.products.map((p) =>
        p.id === productId ? { ...p, readyStock: p.readyStock + qty } : p
      );
      await writeDb({
        ...db,
        products,
        productionLogs: [log, ...(db.productionLogs || [])],
      });
      return NextResponse.json({ ok: true, log });
    }

    if (action === "wastage") {
      const { productId, quantity, date, reason } = body;
      const qty = Number(quantity || 0);
      const prod = (db.products || []).find((p) => p.id === productId);
      if (!prod || qty <= 0 || qty > prod.readyStock) {
        return NextResponse.json(
          { ok: false, error: "Invalid or insufficient ready stock." },
          { status: 400 }
        );
      }
      const log = {
        id: `wl-${Date.now()}`,
        productId: prod.id,
        productName: prod.name,
        quantity: qty,
        unit: prod.unit || "pcs",
        lossValue: qty * Number(prod.price || 0),
        date: date || getRelativeDate(0),
        reason: reason?.trim() || "Damaged / Expired",
      };
      const products = db.products.map((p) =>
        p.id === productId ? { ...p, readyStock: Math.max(0, p.readyStock - qty) } : p
      );
      await writeDb({
        ...db,
        products,
        wastageLogs: [log, ...(db.wastageLogs || [])],
      });
      return NextResponse.json({ ok: true, log });
    }

    return NextResponse.json(
      { ok: false, error: "Invalid stock action." },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Server error" },
      { status: 500 }
    );
  }
}
