"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Croissant, User, Mail, Phone, Lock, Languages, ArrowRight, ShieldCheck } from "lucide-react";
import { useBakeryStore } from "@/store/useBakeryStore";
import { getTranslator } from "@/data/translations";

export default function RegisterPage() {
  const register = useBakeryStore((s) => s.register);
  const currentUser = useBakeryStore((s) => s.currentUser);
  const token = useBakeryStore((s) => s.token);
  const hasHydrated = useBakeryStore((s) => s._hasHydrated);
  const language = useBakeryStore((s) => s.language);
  const setLanguage = useBakeryStore((s) => s.setLanguage);
  const shopProfile = useBakeryStore((s) => s.shopProfile);

  const t = getTranslator(language);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("MANAGER");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!hasHydrated) return;
    if (token && currentUser) {
      window.location.assign(currentUser.role === "HEAD_BAKER" ? "/dough" : "/");
    }
  }, [hasHydrated, token, currentUser]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!name.trim() || !email.trim()) {
      setErrorMsg("Name and email are required.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    const res = await register({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      role,
      password,
    });
    setSubmitting(false);

    if (res.ok) {
      window.location.assign(res.user?.role === "HEAD_BAKER" ? "/dough" : "/");
    } else {
      setErrorMsg(res.error || "Registration failed.");
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col justify-center px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="flex justify-end mb-4">
          <button
            type="button"
            onClick={() => setLanguage(language === "en" ? "bn" : "en")}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 shadow-xs hover:bg-stone-50 transition-colors cursor-pointer"
          >
            <Languages className="h-3.5 w-3.5 text-amber-700" />
            <span>{language === "en" ? "বাংলা" : "English"}</span>
          </button>
        </div>

        <div className="rounded-2xl border border-stone-200/80 bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-600 text-white shadow-sm mb-3">
              <Croissant className="h-6 w-6" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-stone-900">
              {shopProfile?.name || "Sonar Bangla Bakery"}
            </h1>
            <p className="text-xs font-medium text-amber-700 mt-0.5">
              {t("registerTitle")}
            </p>
            <p className="text-sm text-stone-500 mt-1.5">{t("registerSubtitle")}</p>
          </div>

          {errorMsg ? (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                {t("fullNameLabel")}
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("fullNamePlaceholder")}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/50 pl-9 pr-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                {t("emailLabel")}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("emailPlaceholder")}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/50 pl-9 pr-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                {t("phoneOptionalLabel")}
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t("phonePlaceholder")}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/50 pl-9 pr-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                {t("roleLabel")}
              </label>
              <div className="relative">
                <ShieldCheck className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/50 pl-9 pr-3 py-2.5 text-sm text-stone-900 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                >
                  <option value="OWNER">{t("roleOwner")}</option>
                  <option value="MANAGER">{t("roleManager")}</option>
                  <option value="HEAD_BAKER">{t("roleHeadBaker")}</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                {t("passwordMinLabel")}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("loginPasswordPlaceholder")}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/50 pl-9 pr-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-amber-700 disabled:opacity-60 transition-colors cursor-pointer mt-2"
            >
              <span>{submitting ? t("registering") : t("registerButton")}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-stone-100 text-center text-xs text-stone-600">
            <span>{t("alreadyHaveAccount")} </span>
            <Link
              href="/login"
              className="font-semibold text-amber-700 hover:text-amber-800 underline underline-offset-2"
            >
              {t("signInLink")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
