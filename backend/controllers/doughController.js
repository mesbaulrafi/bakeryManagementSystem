import { readDb, writeDb, getRelativeDate } from "../config/db.js";

export const getDough = async (_req, res) => {
  const db = await readDb();
  res.json({ ok: true, doughRecipes: db.doughRecipes || [], dailyDoughLogs: db.dailyDoughLogs || [] });
};

export const createRecipe = async (req, res) => {
  const { name, category = "Bread", ingredients = [] } = req.body || {};
  if (!name?.trim()) return res.status(400).json({ ok: false, error: "Recipe name is required." });
  const db = await readDb();
  const newRecipe = {
    id: `recipe-${Date.now()}`,
    name: name.trim(),
    category: category.trim(),
    ingredients,
  };
  await writeDb({ ...db, doughRecipes: [...(db.doughRecipes || []), newRecipe] });
  res.status(201).json({ ok: true, recipe: newRecipe });
};

export const updateRecipe = async (req, res) => {
  const { id } = req.params;
  const { name, category, ingredients } = req.body || {};
  const db = await readDb();
  let updated = null;
  const doughRecipes = (db.doughRecipes || []).map((r) => {
    if (r.id !== id) return r;
    updated = {
      ...r,
      ...(name !== undefined ? { name: name.trim() } : {}),
      ...(category !== undefined ? { category: category.trim() } : {}),
      ...(ingredients !== undefined ? { ingredients } : {}),
    };
    return updated;
  });
  if (!updated) return res.status(404).json({ ok: false, error: "Recipe not found." });
  await writeDb({ ...db, doughRecipes });
  res.json({ ok: true, recipe: updated });
};

export const deleteRecipe = async (req, res) => {
  const { id } = req.params;
  const db = await readDb();
  const doughRecipes = (db.doughRecipes || []).filter((r) => r.id !== id);
  await writeDb({ ...db, doughRecipes });
  res.json({ ok: true, id });
};

export const confirmDoughBatch = async (req, res) => {
  const { entries = [], date } = req.body || {};
  const validEntries = entries.filter((e) => e.recipeId && Number(e.batchCount) > 0);
  if (validEntries.length === 0) {
    return res.status(400).json({ ok: false, error: "Add at least one dough batch." });
  }
  const db = await readDb();
  const usageMap = new Map();
  const summaryBatches = [];

  for (const entry of validEntries) {
    const recipe = (db.doughRecipes || []).find((r) => r.id === entry.recipeId);
    if (!recipe) return res.status(404).json({ ok: false, error: `Recipe ${entry.recipeId} not found.` });
    const count = Number(entry.batchCount);
    summaryBatches.push({ recipeId: recipe.id, recipeName: recipe.name, batchCount: count });
    for (const ing of recipe.ingredients || []) {
      const prev = usageMap.get(ing.materialId) || 0;
      usageMap.set(ing.materialId, prev + Number(ing.quantity || 0) * count);
    }
  }

  for (const [matId, needed] of usageMap.entries()) {
    const mat = (db.rawMaterials || []).find((m) => m.id === matId);
    if (!mat || needed > mat.currentStock) {
      return res.status(400).json({
        ok: false,
        error: `Insufficient stock for ${mat ? mat.name : matId}.`,
      });
    }
  }

  const logDate = date || getRelativeDate(0);
  const newOutLogs = [];
  const rawMaterials = (db.rawMaterials || []).map((m) => {
    const used = usageMap.get(m.id);
    if (!used) return m;
    newOutLogs.push({
      id: `mlog-${Date.now()}-${m.id}`,
      materialId: m.id,
      materialName: m.name,
      type: "OUT",
      quantity: Number(used.toFixed(2)),
      unit: m.unit,
      cost: Number((used * m.unitPrice).toFixed(2)),
      date: logDate,
      note: "Dough Production (খামিরের কাজ)",
    });
    return { ...m, currentStock: Math.max(0, Number((m.currentStock - used).toFixed(2))) };
  });

  const newDoughLog = {
    id: `dlog-${Date.now()}`,
    date: logDate,
    batches: summaryBatches,
  };

  await writeDb({
    ...db,
    rawMaterials,
    materialLogs: [...newOutLogs, ...(db.materialLogs || [])],
    dailyDoughLogs: [newDoughLog, ...(db.dailyDoughLogs || [])],
  });
  res.status(201).json({ ok: true, log: newDoughLog, rawMaterials, materialLogs: newOutLogs });
};
