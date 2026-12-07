"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Croissant, Lock, Mail, Languages, ArrowRight, ShieldCheck, ShoppingBag, Wheat, Loader2 } from "lucide-react";
import { useBakeryStore } from "@/store/useBakeryStore";
import { getTranslator } from "@/data/translations";

const DEMO_ACCOUNTS = [
  {
    role: "OWNER",
    labelKey: "roleOwner",
    identifier: "owner@bakery.com",
    password: "123456",
    icon: ShieldCheck,
    badgeClass: "bg-amber-100 text-amber-900 border-amber-200 hover:bg-amber-200/70",
  },
  {
    role: "MANAGER",
    labelKey: "roleManager",
    identifier: "manager@bakery.com",
    password: "123456",
    icon: ShoppingBag,
    badgeClass: "bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100/70",
  },
  {
    role: "HEAD_BAKER",
    labelKey: "roleHeadBaker",
    identifier: "baker@bakery.com",
    password: "123456",
    icon: Wheat,
    badgeClass: "bg-orange-50 text-orange-900 border-orange-200 hover:bg-orange-100/70",
  },
];

export default function LoginPage() {
  const router = useRouter();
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
  const [activeDemoRole, setActiveDemoRole] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!hasHydrated) return;
    if (token && currentUser) {
      window.location.assign(currentUser.role === "HEAD_BAKER" ? "/dough" : "/");
    }
  }, [hasHydrated, token, currentUser]);

  const performLogin = async (idValue, passValue, demoRole = null) => {
    setErrorMsg("");
    setSubmitting(true);
    setActiveDemoRole(demoRole);
    const res = await login(idValue.trim(), passValue);
    setSubmitting(false);
    setActiveDemoRole(null);

    if (res.ok) {
      window.location.assign(res.user?.role === "HEAD_BAKER" ? "/dough" : "/");
    } else {
      setErrorMsg(res.error || "Invalid credentials");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) return;
    await performLogin(identifier, password);
  };

  const handleDemoLogin = async (account) => {
    setIdentifier(account.identifier);
    setPassword(account.password);
    await performLogin(account.identifier, account.password, account.role);
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col justify-center px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        {/* Top language toggle */}
        <div className="flex justify-end mb-4">
          <button
            type="button"
            onClick={() => setLanguage(language === "en" ? "bn" : "en")}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 shadow-xs hover:bg-stone-50 transition-colors"
          >
            <Languages className="h-3.5 w-3.5 text-amber-700" />
            <span>{language === "en" ? "বাংলা" : "English"}</span>
          </button>
        </div>

        {/* Main login card */}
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

          {/* Quick Demo Login */}
          <div className="mt-6 pt-5 border-t border-stone-100">
            <div className="text-center mb-3">
              <p className="text-xs font-semibold text-stone-700">
                {t("demoLoginTitle")}
              </p>
              <p className="text-[11px] text-stone-500">
                {t("demoLoginSubtitle")}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                const isDemoLoading = submitting && activeDemoRole === acc.role;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleDemoLogin(acc)}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-center transition-colors cursor-pointer disabled:opacity-60 ${acc.badgeClass}`}
                  >
                    {isDemoLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Icon className="h-4 w-4" />
                    )}
                    <span className="text-[11px] font-semibold leading-tight">
                      {t(acc.labelKey)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
