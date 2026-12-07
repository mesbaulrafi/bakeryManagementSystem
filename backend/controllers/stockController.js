import { readDb, writeDb, getRelativeDate } from "../config/db.js";

export const getStock = async (_req, res) => {
  const db = await readDb();
  res.json({
    ok: true,
    rawMaterials: db.rawMaterials || [],
    materialLogs: db.materialLogs || [],
    products: db.products || [],
    productionLogs: db.productionLogs || [],
    wastageLogs: db.wastageLogs || [],
  });
};

export const createMaterial = async (req, res) => {
  const { name, unit, currentStock = 0, minAlertLevel = 0, unitPrice = 0 } = req.body || {};
  if (!name?.trim()) return res.status(400).json({ ok: false, error: "Material name is required." });
  const db = await readDb();
  const newMat = {
    id: `mat-${Date.now()}`,
    name: name.trim(),
    unit: unit?.trim() || "kg",
    currentStock: Math.max(0, Number(currentStock || 0)),
    minAlertLevel: Math.max(0, Number(minAlertLevel || 0)),
    unitPrice: Math.max(0, Number(unitPrice || 0)),
  };
  await writeDb({ ...db, rawMaterials: [...(db.rawMaterials || []), newMat] });
  res.status(201).json({ ok: true, material: newMat });
};

export const deleteMaterial = async (req, res) => {
  const { id } = req.params;
  const db = await readDb();
  const rawMaterials = (db.rawMaterials || []).filter((m) => m.id !== id);
  await writeDb({ ...db, rawMaterials });
  res.json({ ok: true, id });
};

export const stockIn = async (req, res) => {
  const { materialId, qty, quantity, cost, unitPrice, date, note } = req.body || {};
  const amount = Number(qty ?? quantity ?? 0);
  if (!materialId || amount <= 0) {
    return res.status(400).json({ ok: false, error: "Valid materialId and qty > 0 required." });
  }
  const db = await readDb();
  const mat = (db.rawMaterials || []).find((m) => m.id === materialId);
  if (!mat) return res.status(404).json({ ok: false, error: "Material not found." });

  const newUnitPrice =
    unitPrice !== undefined
      ? Number(unitPrice)
      : cost && amount > 0
      ? Number((Number(cost) / amount).toFixed(2))
      : mat.unitPrice;

  const updatedMat = {
    ...mat,
    currentStock: Number((mat.currentStock + amount).toFixed(2)),
    unitPrice: newUnitPrice,
  };
  const newLog = {
    id: `mlog-${Date.now()}`,
    materialId: mat.id,
    materialName: mat.name,
    type: "IN",
    quantity: amount,
    unit: mat.unit,
    cost: Number(cost || amount * newUnitPrice),
    date: date || getRelativeDate(0),
    note: note?.trim() || "Stock in",
  };
  const rawMaterials = (db.rawMaterials || []).map((m) => (m.id === materialId ? updatedMat : m));
  const materialLogs = [newLog, ...(db.materialLogs || [])];
  await writeDb({ ...db, rawMaterials, materialLogs });
  res.status(201).json({ ok: true, material: updatedMat, log: newLog });
};

export const stockOut = async (req, res) => {
  const { materialId, qty, quantity, date, note } = req.body || {};
  const amount = Number(qty ?? quantity ?? 0);
  if (!materialId || amount <= 0) {
    return res.status(400).json({ ok: false, error: "Valid materialId and qty > 0 required." });
  }
  const db = await readDb();
  const mat = (db.rawMaterials || []).find((m) => m.id === materialId);
  if (!mat) return res.status(404).json({ ok: false, error: "Material not found." });
  if (amount > mat.currentStock) {
    return res.status(400).json({ ok: false, error: `Insufficient stock for ${mat.name}.` });
  }
  const updatedMat = {
    ...mat,
    currentStock: Math.max(0, Number((mat.currentStock - amount).toFixed(2))),
  };
  const newLog = {
    id: `mlog-${Date.now()}`,
    materialId: mat.id,
    materialName: mat.name,
    type: "OUT",
    quantity: amount,
    unit: mat.unit,
    cost: Number((amount * mat.unitPrice).toFixed(2)),
    date: date || getRelativeDate(0),
    note: note?.trim() || "Stock out",
  };
  const rawMaterials = (db.rawMaterials || []).map((m) => (m.id === materialId ? updatedMat : m));
  const materialLogs = [newLog, ...(db.materialLogs || [])];
  await writeDb({ ...db, rawMaterials, materialLogs });
  res.status(201).json({ ok: true, material: updatedMat, log: newLog });
};

export const createProduct = async (req, res) => {
  const { name, category = "Bread", price = 0, readyStock = 0, unit = "pcs" } = req.body || {};
  if (!name?.trim()) return res.status(400).json({ ok: false, error: "Product name is required." });
  const db = await readDb();
  const newProduct = {
    id: `prod-${Date.now()}`,
    name: name.trim(),
    category: category.trim(),
    price: Math.max(0, Number(price || 0)),
    readyStock: Math.max(0, Number(readyStock || 0)),
    unit: unit.trim(),
  };
  await writeDb({ ...db, products: [...(db.products || []), newProduct] });
  res.status(201).json({ ok: true, product: newProduct });
};

export const deleteProduct = async (req, res) => {
  const { id } = req.params;
  const db = await readDb();
  const products = (db.products || []).filter((p) => p.id !== id);
  await writeDb({ ...db, products });
  res.json({ ok: true, id });
};

export const addProduction = async (req, res) => {
  const { productId, qty, quantity, date, note } = req.body || {};
  const amount = Number(qty ?? quantity ?? 0);
  if (!productId || amount <= 0) {
    return res.status(400).json({ ok: false, error: "Valid productId and qty > 0 required." });
  }
  const db = await readDb();
  const prod = (db.products || []).find((p) => p.id === productId);
  if (!prod) return res.status(404).json({ ok: false, error: "Product not found." });

  const updatedProd = { ...prod, readyStock: prod.readyStock + amount };
  const newLog = {
    id: `plog-${Date.now()}`,
    productId: prod.id,
    productName: prod.name,
    quantity: amount,
    unit: prod.unit,
    date: date || getRelativeDate(0),
    note: note?.trim() || "Fresh production",
  };
  const products = (db.products || []).map((p) => (p.id === productId ? updatedProd : p));
  const productionLogs = [newLog, ...(db.productionLogs || [])];
  await writeDb({ ...db, products, productionLogs });
  res.status(201).json({ ok: true, product: updatedProd, log: newLog });
};

export const addWastage = async (req, res) => {
  const { itemName, productId, materialId, qty, quantity, lossAmount = 0, date, note, reason } = req.body || {};
  const amount = Number(qty ?? quantity ?? 0);
  if (amount <= 0) return res.status(400).json({ ok: false, error: "Quantity must be > 0." });
  const db = await readDb();
  let products = db.products || [];
  let rawMaterials = db.rawMaterials || [];
  let resolvedName = itemName?.trim() || "Wastage Item";

  if (productId) {
    products = products.map((p) => {
      if (p.id !== productId) return p;
      resolvedName = p.name;
      return { ...p, readyStock: Math.max(0, p.readyStock - amount) };
    });
  } else if (materialId) {
    rawMaterials = rawMaterials.map((m) => {
      if (m.id !== materialId) return m;
      resolvedName = m.name;
      return { ...m, currentStock: Math.max(0, Number((m.currentStock - amount).toFixed(2))) };
    });
  }

  const newWastage = {
    id: `wlog-${Date.now()}`,
    itemName: resolvedName,
    productId: productId || null,
    materialId: materialId || null,
    quantity: amount,
    lossAmount: Number(lossAmount || 0),
    date: date || getRelativeDate(0),
    note: (note || reason)?.trim() || "Wastage / spoilage",
  };
  await writeDb({
    ...db,
    products,
    rawMaterials,
    wastageLogs: [newWastage, ...(db.wastageLogs || [])],
  });
  res.status(201).json({ ok: true, wastage: newWastage, products, rawMaterials });
};
