import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { readDb, writeDb } from "../config/db.js";

const DEFAULT_USERS = [
  { id: "usr-owner", name: "Bakery Owner", email: "owner@bakery.com", phone: "01700000001", role: "OWNER" },
  { id: "usr-manager", name: "Bakery Manager", email: "manager@bakery.com", phone: "01700000002", role: "MANAGER" },
  { id: "usr-baker", name: "Head Baker", email: "baker@bakery.com", phone: "01700000003", role: "HEAD_BAKER" },
  { id: "usr-owner-bd", name: "Bakery Owner", email: "owner@bakery.bd", phone: "01700000004", role: "OWNER" },
  { id: "usr-manager-bd", name: "Bakery Manager", email: "manager@bakery.bd", phone: "01700000005", role: "MANAGER" },
  { id: "usr-baker-bd", name: "Head Baker", email: "baker@bakery.bd", phone: "01700000006", role: "HEAD_BAKER" },
];

function signToken(user) {
  const secret = process.env.JWT_SECRET || "bakery_super_secret_jwt_key_2026";
  return jwt.sign({ id: user.id, role: user.role }, secret, { expiresIn: "7d" });
}

/**
 * Ensures the 3 default demo accounts exist in db.users.
 */
export async function ensureDefaultUsers() {
  const db = await readDb();
  const existing = db.users || [];
  let changed = false;
  const hashedPassword = await bcrypt.hash("123456", 10);

  const users = [...existing];
  for (const def of DEFAULT_USERS) {
    if (!users.some((u) => u.email === def.email)) {
      users.push({ ...def, password: hashedPassword });
      changed = true;
    }
  }

  if (changed) {
    await writeDb({ ...db, users });
  }
  return users;
}

/**
 * POST /api/auth/login
 */
export const login = async (req, res) => {
  const { email, phone, identifier, password } = req.body || {};
  const loginId = (identifier || email || phone || "").trim().toLowerCase();
  if (!loginId || !password) {
    const msg = "Email/phone and password are required.";
    return res.status(400).json({ ok: false, error: msg, message: msg });
  }

  const users = await ensureDefaultUsers();
  const user = users.find(
    (u) => u.email.toLowerCase() === loginId || (u.phone && u.phone === loginId)
  );
  if (!user) {
    const msg = "Invalid credentials.";
    return res.status(401).json({ ok: false, error: msg, message: msg });
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    const msg = "Invalid credentials.";
    return res.status(401).json({ ok: false, error: msg, message: msg });
  }

  const token = signToken(user);
  res.json({
    ok: true,
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
};

/**
 * GET /api/auth/me
 */
export const getMe = async (req, res) => {
  res.json({ ok: true, user: req.user });
};
