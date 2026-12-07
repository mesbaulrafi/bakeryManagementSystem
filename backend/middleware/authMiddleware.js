import jwt from "jsonwebtoken";
import { readDb } from "../config/db.js";

/**
 * Verifies the Bearer JWT token and attaches req.user.
 */
export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ ok: false, error: "Not authorized, no token." });
    }

    const token = authHeader.split(" ")[1];
    const secret = process.env.JWT_SECRET || "bakery_super_secret_jwt_key_2026";
    const decoded = jwt.verify(token, secret);

    const db = await readDb();
    const user = (db.users || []).find((u) => u.id === decoded.id);
    if (!user) {
      return res.status(401).json({ ok: false, error: "User not found." });
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    };
    next();
  } catch (err) {
    return res.status(401).json({ ok: false, error: "Not authorized, token failed." });
  }
};

/**
 * Restricts route access to specified roles.
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        ok: false,
        error: `Role (${req.user?.role || "NONE"}) is not authorized to access this resource.`,
      });
    }
    next();
  };
};
