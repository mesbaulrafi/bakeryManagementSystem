import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { getRelativeDate } from "@/data/bakeryMockData";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({ ok: true, sales: db.sales || [] });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { shopId, shopName, phone, area, items, discount = 0, paidAmount, date } =
      body || {};

    const cleanItems = (items || [])
      .filter((i) => i.productId && Number(i.qty) > 0)
      .map((i) => ({
        productId: i.productId,
        name: i.name,
        qty: Number(i.qty),
        price: Number(i.price),
      }));

    if (cleanItems.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Add at least one product." },
        { status: 400 }
      );
    }

    const db = await readDb();
    for (const item of cleanItems) {
      const prod = (db.products || []).find((p) => p.id === item.productId);
      if (!prod) {
        return NextResponse.json(
          { ok: false, error: `Product ${item.name} not found.` },
          { status: 404 }
        );
      }
      if (item.qty > prod.readyStock) {
        return NextResponse.json(
          {
            ok: false,
            error: `Insufficient stock for ${prod.name} (Available: ${prod.readyStock}).`,
          },
          { status: 400 }
        );
      }
    }

    const subtotal = cleanItems.reduce((s, i) => s + i.qty * i.price, 0);
    const cleanDiscount = Math.min(subtotal, Math.max(0, Number(discount || 0)));
    const totalBill = Math.max(0, subtotal - cleanDiscount);
    const paid = Math.min(totalBill, Math.max(0, Number(paidAmount || 0)));
    const dueAmount = Math.max(0, totalBill - paid);
    const saleDate = date || getRelativeDate(0);

    const maxOrderNum = (db.sales || []).reduce((max, s) => {
      const num = parseInt(String(s.id).replace(/\D/g, ""), 10);
      return Number.isNaN(num) ? max : Math.max(max, num);
    }, 1043);

    const newSale = {
      id: `ORD-${maxOrderNum + 1}`,
      shopId: shopId || "",
      shopName: (shopName || "").trim() || "Wholesale Shop",
      phone: (phone || "").trim() || "N/A",
      area: (area || "").trim() || "",
      items: cleanItems,
      subtotal,
      discount: cleanDiscount,
      totalBill,
      paidAmount: paid,
      dueAmount,
      date: saleDate,
      paymentHistory:
        paid > 0
          ? [
              {
                id: `pay-${Date.now()}`,
                date: saleDate,
                amount: paid,
                note: dueAmount === 0 ? "Full payment" : "Initial payment",
              },
            ]
          : [],
    };

    const updatedProducts = (db.products || []).map((prod) => {
      const soldQty = cleanItems
        .filter((i) => i.productId === prod.id)
        .reduce((sum, i) => sum + i.qty, 0);
      if (soldQty <= 0) return prod;
      return { ...prod, readyStock: Math.max(0, prod.readyStock - soldQty) };
    });

    await writeDb({
      ...db,
      sales: [newSale, ...(db.sales || [])],
      products: updatedProducts,
    });

    return NextResponse.json({ ok: true, sale: newSale }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const body = await request.json();
    const { saleId, collectAmount, paymentDate, note } = body || {};
    const amount = Number(collectAmount || 0);
    if (!saleId || amount <= 0) {
      return NextResponse.json(
        { ok: false, error: "Valid saleId and collectAmount required." },
        { status: 400 }
      );
    }

    const db = await readDb();
    const payDate = paymentDate || getRelativeDate(0);
    let updatedSale = null;

    const updatedSales = (db.sales || []).map((sale) => {
      if (sale.id !== saleId) return sale;
      const applied = Math.min(sale.dueAmount, amount);
      const updatedPaid = sale.paidAmount + applied;
      const updatedDue = Math.max(0, sale.totalBill - updatedPaid);
      const baseHistory = Array.isArray(sale.paymentHistory)
        ? sale.paymentHistory
        : [];
      updatedSale = {
        ...sale,
        paidAmount: updatedPaid,
        dueAmount: updatedDue,
        paymentHistory: [
          ...baseHistory,
          {
            id: `pay-${Date.now()}`,
            date: payDate,
            amount: applied,
            note: note?.trim() || "Baki collection",
          },
        ],
      };
      return updatedSale;
    });

    if (!updatedSale) {
      return NextResponse.json(
        { ok: false, error: "Sale not found." },
        { status: 404 }
      );
    }

    await writeDb({ ...db, sales: updatedSales });
    return NextResponse.json({ ok: true, sale: updatedSale });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Server error" },
      { status: 500 }
    );
  }
}
