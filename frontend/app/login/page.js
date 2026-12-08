"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Croissant, Lock, Mail, Languages, ArrowRight } from "lucide-react";
import { useBakeryStore } from "@/store/useBakeryStore";
import { getTranslator } from "@/data/translations";

export default function LoginPage() {
  const login = useBakeryStore((s) => s.login);
  const currentUser = useBakeryStore((s) => s.currentUser);
  const token = useBakeryStore((s) => s.token);
  const hasHydrated = useBakeryStore((s) => s._hasHydrated);
  const language = useBakeryStore((s) => s.language);
  const setLanguage = useBakeryStore((s) => s.setLanguage);
  const shopProfile = useBakeryStore((s) => s.shopProfile);

  const t = getTranslator(language);

  const [identifier, setIdentifier] = useState("");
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
    if (!identifier.trim() || !password) return;

    setErrorMsg("");
    setSubmitting(true);
    const res = await login(identifier.trim(), password);
    setSubmitting(false);

    if (res.ok) {
      window.location.assign(res.user?.role === "HEAD_BAKER" ? "/dough" : "/");
    } else {
      setErrorMsg(res.error || "Invalid credentials");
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
              {t("appSubtitle")}
            </p>
            <p className="text-sm text-stone-500 mt-2">{t("loginSubtitle")}</p>
          </div>

          {errorMsg ? (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                {t("loginIdentifierLabel")}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={t("loginIdentifierPlaceholder")}
                  className="w-full rounded-xl border border-stone-200 bg-stone-50/50 pl-9 pr-3 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                {t("loginPasswordLabel")}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                <input
                  type="password"
                  required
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
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-amber-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <span>{submitting ? t("signingIn") : t("loginButton")}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-stone-100 text-center text-xs text-stone-600">
            <span>{t("noAccountYet")} </span>
            <Link
              href="/register"
              className="font-semibold text-amber-700 hover:text-amber-800 underline underline-offset-2"
            >
              {t("createAccount")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
