import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const VALID_ROLES = ["OWNER", "MANAGER", "HEAD_BAKER"];

function signToken(user) {
  const secret = process.env.JWT_SECRET || "bakery_super_secret_jwt_key_2026";
  return jwt.sign({ id: user._id, role: user.role }, secret, { expiresIn: "7d" });
}

/**
 * POST /api/auth/register
 */
export const register = async (req, res) => {
  try {
    const { name, email, phone, password, role = "OWNER" } = req.body || {};
    const cleanName = (name || "").trim();
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanPhone = (phone || "").trim();

    if (!cleanName || !cleanEmail || !password) {
      const msg = "Name, email, and password are required.";
      return res.status(400).json({ ok: false, error: msg, message: msg });
    }

    if (String(password).length < 6) {
      const msg = "Password must be at least 6 characters.";
      return res.status(400).json({ ok: false, error: msg, message: msg });
    }

    if (!VALID_ROLES.includes(role)) {
      const msg = "Invalid role. Must be OWNER, MANAGER, or HEAD_BAKER.";
      return res.status(400).json({ ok: false, error: msg, message: msg });
    }

    const duplicateQuery = cleanPhone
      ? { $or: [{ email: cleanEmail }, { phone: cleanPhone }] }
      : { email: cleanEmail };

    const existingUser = await User.findOne(duplicateQuery);
    if (existingUser) {
      const msg = "User with this email or phone already exists.";
      return res.status(409).json({ ok: false, error: msg, message: msg });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);
    const userPayload = {
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
      role,
    };
    if (cleanPhone) {
      userPayload.phone = cleanPhone;
    }

    const user = await User.create(userPayload);
    const token = signToken(user);

    res.status(201).json({
      ok: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone || "",
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Register error:", err);
    const msg = err?.message || "Registration failed.";
    res.status(500).json({ ok: false, error: msg, message: msg });
  }
};

/**
 * POST /api/auth/login
 */
export const login = async (req, res) => {
  try {
    const { email, phone, identifier, password } = req.body || {};
    const loginId = (identifier || email || phone || "").trim().toLowerCase();

    if (!loginId || !password) {
      const msg = "Email/phone and password are required.";
      return res.status(400).json({ ok: false, error: msg, message: msg });
    }

    const user = await User.findOne({
      $or: [{ email: loginId }, { phone: loginId }],
    });

    if (!user) {
      const msg = "Invalid credentials.";
      return res.status(401).json({ ok: false, error: msg, message: msg });
    }

    const isMatch = await bcrypt.compare(String(password), user.password);
    if (!isMatch) {
      const msg = "Invalid credentials.";
      return res.status(401).json({ ok: false, error: msg, message: msg });
    }

    const token = signToken(user);
    res.json({
      ok: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone || "",
        role: user.role,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    const msg = err?.message || "Login failed.";
    res.status(500).json({ ok: false, error: msg, message: msg });
  }
};

/**
 * GET /api/auth/me
 */
export const getMe = async (req, res) => {
  res.json({ ok: true, user: req.user });
};
