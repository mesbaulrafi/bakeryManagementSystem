import { readDb, writeDb, resetDb } from "../config/db.js";

/**
 * GET /api/health
 * Returns backend service status and entity counts.
 */
export const getHealth = async (_req, res) => {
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
};

/**
 * GET /api/bakery
 * Returns the full bakery state.
 */
export const getBakeryState = async (_req, res) => {
  const db = await readDb();
  res.json({ ok: true, data: db });
};

/**
 * POST /api/bakery
 * Resets or restores the bakery state.
 */
export const updateBakeryState = async (req, res) => {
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
};
