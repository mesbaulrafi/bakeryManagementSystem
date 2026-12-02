import express from "express";
import cors from "cors";
import { readDb, writeDb, resetDb, getRelativeDate } from "./db.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "2mb" }));

// Health check
app.get("/api/health", async (_req, res) => {
  const db = await readDb();
  res.json({
    ok: true,
    service: "bakery-management-backend",
    timestamp: new Date().toISOString(),
    counts: {
      rawMaterials: db.rawMaterials?.length || 0,
      products: db.products?.length || 0,
      shops: db.shops?.length || 0,
      sales: db.sales?.length || 0,
      staff: db.staff?.length || 0,
    },
  });
});

// Full bakery state / reset / restore
app.get("/api/bakery", async (_req, res) => {
  const db = await readDb();
  res.json({ ok: true, data: db });
});

app.post("/api/bakery", async (req, res) => {
  const { action, data } = req.body || {};
  if (action === "reset") {
    const fresh = await resetDb();
    return res.json({ ok: true, data: fresh });
  }
  if (action === "restore" && data) {
    const current = await readDb();
    const restored = await writeDb({ ...current, ...data });
    return res.json({ ok: true, data: restored });
  }
  res.status(400).json({ ok: false, error: "Invalid action." });
});

// Wholesale Shops
app.get("/api/shops", async (_req, res) => {
  const db = await readDb();
  res.json({ ok: true, shops: db.shops || [] });
});

app.post("/api/shops", async (req, res) => {
  const { shopName, proprietorName, phone, area } = req.body || {};
  if (!shopName?.trim()) {
    return res.status(400).json({ ok: false, error: "Shop name is required." });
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
  res.status(201).json({ ok: true, shop: newShop });
});

// Wholesale Sales & Baki Collection
app.get("/api/sales", async (_req, res) => {
  const db = await readDb();
  res.json({ ok: true, sales: db.sales || [] });
});

app.post("/api/sales", async (req, res) => {
  const { shopId, shopName, phone, area, items, discount = 0, paidAmount, date } =
    req.body || {};
  const cleanItems = (items || []).filter((i) => i.productId && Number(i.qty) > 0);
  if (cleanItems.length === 0) {
    return res.status(400).json({ ok: false, error: "Add at least one product." });
  }

  const db = await readDb();
  for (const item of cleanItems) {
    const prod = (db.products || []).find((p) => p.id === item.productId);
    if (!prod || Number(item.qty) > prod.readyStock) {
      return res.status(400).json({ ok: false, error: `Insufficient stock for ${item.name}.` });
    }
  }

  const subtotal = cleanItems.reduce((s, i) => s + Number(i.qty) * Number(i.price), 0);
  const cleanDiscount = Math.min(subtotal, Math.max(0, Number(discount || 0)));
  const totalBill = Math.max(0, subtotal - cleanDiscount);
  const paid = Math.min(totalBill, Math.max(0, Number(paidAmount || 0)));
  const dueAmount = Math.max(0, totalBill - paid);
  const saleDate = date || getRelativeDate(0);

  const newSale = {
    id: `ORD-${Date.now().toString().slice(-4)}`,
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
    paymentHistory: paid > 0 ? [{ id: `pay-${Date.now()}`, date: saleDate, amount: paid, note: "Initial payment" }] : [],
  };

  const products = (db.products || []).map((p) => {
    const sold = cleanItems.filter((i) => i.productId === p.id).reduce((s, i) => s + Number(i.qty), 0);
    return sold > 0 ? { ...p, readyStock: Math.max(0, p.readyStock - sold) } : p;
  });

  await writeDb({ ...db, sales: [newSale, ...(db.sales || [])], products });
  res.status(201).json({ ok: true, sale: newSale });
});

app.patch("/api/sales", async (req, res) => {
  const { saleId, collectAmount, paymentDate, note } = req.body || {};
  const amount = Number(collectAmount || 0);
  if (!saleId || amount <= 0) {
    return res.status(400).json({ ok: false, error: "Valid saleId and collectAmount required." });
  }
  const db = await readDb();
  let updatedSale = null;
  const sales = (db.sales || []).map((sale) => {
    if (sale.id !== saleId) return sale;
    const applied = Math.min(sale.dueAmount, amount);
    const updatedPaid = sale.paidAmount + applied;
    updatedSale = {
      ...sale,
      paidAmount: updatedPaid,
      dueAmount: Math.max(0, sale.totalBill - updatedPaid),
      paymentHistory: [
        ...(sale.paymentHistory || []),
        { id: `pay-${Date.now()}`, date: paymentDate || getRelativeDate(0), amount: applied, note: note?.trim() || "Baki collection" },
      ],
    };
    return updatedSale;
  });
  if (!updatedSale) return res.status(404).json({ ok: false, error: "Sale not found." });
  await writeDb({ ...db, sales });
  res.json({ ok: true, sale: updatedSale });
});

// Stock, Dough, Manpower, Expenses
app.get("/api/stock", async (_req, res) => {
  const db = await readDb();
  res.json({
    ok: true,
    rawMaterials: db.rawMaterials || [],
    materialLogs: db.materialLogs || [],
    products: db.products || [],
    productionLogs: db.productionLogs || [],
    wastageLogs: db.wastageLogs || [],
  });
});

app.get("/api/dough", async (_req, res) => {
  const db = await readDb();
  res.json({ ok: true, doughRecipes: db.doughRecipes || [], dailyDoughLogs: db.dailyDoughLogs || [] });
});

app.get("/api/manpower", async (_req, res) => {
  const db = await readDb();
  res.json({ ok: true, staff: db.staff || [], salarySettlements: db.salarySettlements || [] });
});

app.get("/api/expenses", async (_req, res) => {
  const db = await readDb();
  res.json({ ok: true, dailyExpenses: db.dailyExpenses || [] });
});

app.post("/api/expenses", async (req, res) => {
  const { category, amount, date, note } = req.body || {};
  const amt = Number(amount || 0);
  if (amt <= 0) return res.status(400).json({ ok: false, error: "Amount must be > 0." });
  const db = await readDb();
  const newExp = {
    id: `exp-${Date.now()}`,
    category: category || "Packaging & Misc",
    amount: amt,
    date: date || getRelativeDate(0),
    note: note?.trim() || "Daily expense",
  };
  await writeDb({ ...db, dailyExpenses: [newExp, ...(db.dailyExpenses || [])] });
  res.status(201).json({ ok: true, expense: newExp });
});

app.listen(PORT, () => {
  console.log(`Bakery Management Backend running on http://localhost:${PORT}`);
});
