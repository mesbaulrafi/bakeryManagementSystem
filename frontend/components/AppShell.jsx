"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  FileSpreadsheet,
  Users,
  Package,
  Wheat,
  WalletCards,
  RotateCcw,
  Printer,
  ChevronLeft,
  ChevronRight,
  Croissant,
  CheckCircle2,
  AlertCircle,
  X,
  Settings,
  Languages,
  Download,
  Upload,
  LogOut,
} from "lucide-react";
import { useBakeryStore } from "@/store/useBakeryStore";
import { formatLocalDate } from "@/data/bakeryMockData";
import { getTranslator } from "@/data/translations";
import Modal from "@/components/Modal";

const NAV_ITEMS = [
  {
    href: "/",
    labelKey: "navDashboard",
    mobileLabelKey: "navDashboardMobile",
    icon: LayoutDashboard,
    titleKey: "navDashboardTitle",
    subKey: "navDashboardSub",
  },
  {
    href: "/sales",
    labelKey: "navSales",
    mobileLabelKey: "navSalesMobile",
    icon: ShoppingBag,
    titleKey: "navSalesTitle",
    subKey: "navSalesSub",
  },
  {
    href: "/reports",
    labelKey: "navReports",
    mobileLabelKey: "navReportsMobile",
    icon: FileSpreadsheet,
    titleKey: "navReportsTitle",
    subKey: "navReportsSub",
  },
  {
    href: "/manpower",
    labelKey: "navManpower",
    mobileLabelKey: "navManpowerMobile",
    icon: Users,
    titleKey: "navManpowerTitle",
    subKey: "navManpowerSub",
  },
  {
    href: "/stock",
    labelKey: "navStock",
    mobileLabelKey: "navStockMobile",
    icon: Package,
    titleKey: "navStockTitle",
    subKey: "navStockSub",
  },
  {
    href: "/dough",
    labelKey: "navDough",
    mobileLabelKey: "navDoughMobile",
    icon: Wheat,
    titleKey: "navDoughTitle",
    subKey: "navDoughSub",
  },
  {
    href: "/expenses",
    labelKey: "navExpenses",
    mobileLabelKey: "navExpensesMobile",
    icon: WalletCards,
    titleKey: "navExpensesTitle",
    subKey: "navExpensesSub",
  },
];

const ROLE_ALLOWED_ROUTES = {
  OWNER: ["/", "/sales", "/reports", "/manpower", "/stock", "/dough", "/expenses"],
  MANAGER: ["/", "/sales", "/stock"],
  HEAD_BAKER: ["/dough", "/stock"],
};

const ROLE_LABEL_KEYS = {
  OWNER: "roleOwner",
  MANAGER: "roleManager",
  HEAD_BAKER: "roleHeadBaker",
};

export default function AppShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const resetDemoData = useBakeryStore((s) => s.resetDemoData);
  const fetchAllData = useBakeryStore((s) => s.fetchAllData);
  const isLoading = useBakeryStore((s) => s.isLoading);
  const hasHydrated = useBakeryStore((s) => s._hasHydrated);
  const token = useBakeryStore((s) => s.token);
  const currentUser = useBakeryStore((s) => s.currentUser);
  const logout = useBakeryStore((s) => s.logout);
  const toast = useBakeryStore((s) => s.toast);
  const showToast = useBakeryStore((s) => s.showToast);
  const clearToast = useBakeryStore((s) => s.clearToast);
  const shopProfile = useBakeryStore((s) => s.shopProfile) || {
    name: "Sonar Bangla Bakery",
    tagline: "Fresh Bread, Cakes & Confectionery",
    address: "Dhaka, Bangladesh",
    phone: "01700-000000",
  };
  const updateShopProfile = useBakeryStore((s) => s.updateShopProfile);
  const language = useBakeryStore((s) => s.language) || "en";
  const setLanguage = useBakeryStore((s) => s.setLanguage);
  const importBackupData = useBakeryStore((s) => s.importBackupData);
  const t = getTranslator(language);

  const allowedRoutes = useMemo(() => {
    const role = currentUser?.role;
    return ROLE_ALLOWED_ROUTES[role] || [];
  }, [currentUser?.role]);

  const visibleNavItems = useMemo(() => {
    if (!currentUser) return [];
    return NAV_ITEMS.filter((item) => allowedRoutes.includes(item.href));
  }, [currentUser, allowedRoutes]);

  useEffect(() => {
    // Hydrate auth state from localStorage before running route guards
    if (typeof window !== "undefined") {
      const savedToken = window.localStorage.getItem("bakery_auth_token");
      const savedUserRaw = window.localStorage.getItem("bakery_current_user");
      let savedUser = null;
      if (savedUserRaw) {
        try {
          savedUser = JSON.parse(savedUserRaw);
        } catch {
          window.localStorage.removeItem("bakery_current_user");
        }
      }
      if (savedToken && savedUser && (!token || !currentUser)) {
        useBakeryStore.setState({ token: savedToken, currentUser: savedUser });
      }
    }
    setAuthReady(true);
  }, [token, currentUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
      router.replace("/login");
    };
    window.addEventListener("bakery:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("bakery:unauthorized", handleUnauthorized);
  }, [logout, router]);

  const isPublicAuthRoute = pathname === "/login" || pathname === "/register";

  useEffect(() => {
    if (!hasHydrated || !authReady) return;
    if (isPublicAuthRoute) return;

    const lsToken =
      typeof window !== "undefined"
        ? window.localStorage.getItem("bakery_auth_token")
        : null;
    const lsUserRaw =
      typeof window !== "undefined"
        ? window.localStorage.getItem("bakery_current_user")
        : null;
    let lsUser = null;
    if (lsUserRaw) {
      try {
        lsUser = JSON.parse(lsUserRaw);
      } catch {
        // ignore invalid JSON
      }
    }

    const effectiveToken = token || lsToken;
    const effectiveUser = currentUser || lsUser;

    if (!effectiveToken || !effectiveUser) {
      router.replace("/login");
      return;
    }

    if (effectiveUser.role === "HEAD_BAKER" && pathname === "/") {
      router.replace("/dough");
      return;
    }

    if (allowedRoutes.length > 0 && !allowedRoutes.includes(pathname)) {
      router.replace(effectiveUser.role === "HEAD_BAKER" ? "/dough" : "/");
    }
  }, [hasHydrated, authReady, pathname, token, currentUser, allowedRoutes, router]);

  useEffect(() => {
    if (!authReady || !token || !currentUser || isPublicAuthRoute) return;
    fetchAllData();
  }, [authReady, token, currentUser, isPublicAuthRoute, fetchAllData]);

  const downloadFile = (content, filename, mimeType) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const s = useBakeryStore.getState();
    const payload = {
      rawMaterials: s.rawMaterials,
      materialLogs: s.materialLogs,
      products: s.products,
      productionLogs: s.productionLogs,
      wastageLogs: s.wastageLogs,
      doughRecipes: s.doughRecipes,
      dailyDoughLogs: s.dailyDoughLogs,
      staff: s.staff,
      shops: s.shops,
      sales: s.sales,
      dailyExpenses: s.dailyExpenses,
      salarySettlements: s.salarySettlements,
      shopProfile: s.shopProfile,
      language: s.language,
    };
    downloadFile(
      JSON.stringify(payload, null, 2),
      `bakery-backup-${formatLocalDate()}.json`,
      "application/json"
    );
    showToast("JSON backup downloaded.");
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || "{}"));
        const ok = importBackupData(parsed);
        if (ok) {
          setSettingsOpen(false);
          showToast("Backup restored successfully.");
        } else {
          showToast("Invalid backup file.", "error");
        }
      } catch {
        showToast("Could not parse JSON backup file.", "error");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const toCsvRow = (cols) =>
    cols.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",");

  const handleExportSalesCsv = () => {
    const rows = useBakeryStore.getState().sales || [];
    const header = toCsvRow(["Order ID", "Date", "Shop Name", "Area", "Phone", "Total Bill", "Paid", "Due"]);
    const body = rows.map((r) =>
      toCsvRow([r.id, r.date, r.shopName || r.customerName, r.area, r.phone, r.totalBill, r.paidAmount, r.dueAmount])
    );
    downloadFile([header, ...body].join("\n"), `sales-${formatLocalDate()}.csv`, "text/csv;charset=utf-8;");
    showToast("Sales CSV exported.");
  };

  const handleExportStockCsv = () => {
    const rows = useBakeryStore.getState().rawMaterials || [];
    const header = toCsvRow(["Material", "Unit", "Current Stock", "Min Alert", "Unit Price"]);
    const body = rows.map((m) =>
      toCsvRow([m.name, m.unit, m.currentStock, m.minAlertLevel, m.unitPrice])
    );
    downloadFile([header, ...body].join("\n"), `stock-${formatLocalDate()}.csv`, "text/csv;charset=utf-8;");
    showToast("Stock CSV exported.");
  };

  const handleExportStaffCsv = () => {
    const rows = useBakeryStore.getState().staff || [];
    const header = toCsvRow(["Name", "Phone", "Role", "Shift", "Daily Salary", "Present Days (Sat-Thu)"]);
    const body = rows.map((w) =>
      toCsvRow([
        w.name,
        w.phone,
        w.role,
        w.shift,
        w.dailySalary,
        ["sat", "sun", "mon", "tue", "wed", "thu"].filter(
          (day) => w.weeklyAttendance?.[day] === true
        ).length,
      ])
    );
    downloadFile([header, ...body].join("\n"), `staff-${formatLocalDate()}.csv`, "text/csv;charset=utf-8;");
    showToast("Staff CSV exported.");
  };

  const [profileName, setProfileName] = useState(shopProfile.name);
  const [profileTagline, setProfileTagline] = useState(shopProfile.tagline);
  const [profileAddress, setProfileAddress] = useState(shopProfile.address);
  const [profilePhone, setProfilePhone] = useState(shopProfile.phone);

  const openSettings = () => {
    setProfileName(shopProfile.name);
    setProfileTagline(shopProfile.tagline);
    setProfileAddress(shopProfile.address);
    setProfilePhone(shopProfile.phone);
    setSettingsOpen(true);
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    updateShopProfile({
      name: profileName.trim() || "Sonar Bangla Bakery",
      tagline: profileTagline.trim() || "Fresh Bread, Cakes & Confectionery",
      address: profileAddress.trim() || "Dhaka, Bangladesh",
      phone: profilePhone.trim() || "01700-000000",
    });
    setSettingsOpen(false);
    showToast("Bakery profile updated.");
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      clearToast();
    }, 3200);
    return () => clearTimeout(timer);
  }, [toast, clearToast]);

  const handleLogout = () => {
    logout();
    router.replace("/login");
  };

  if (isPublicAuthRoute) {
    return <>{children}</>;
  }

  if (!hasHydrated || !authReady || !token || !currentUser) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-600 border-t-transparent" />
      </div>
    );
  }

  const currentNav =
    visibleNavItems.find((item) => item.href === pathname) ||
    visibleNavItems[0] ||
    NAV_ITEMS[0];

  const handleConfirmReset = () => {
    resetDemoData();
    setConfirmResetOpen(false);
    showToast("Demo data restored to fresh Bangladeshi bakery defaults.");
  };

  const todayDisplay = mounted
    ? new Date().toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : formatLocalDate();

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-stone-900 flex flex-col md:flex-row">
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 bg-secondary text-amber-50 border-r border-amber-950/40 transition-all duration-200 print:hidden lg:fixed lg:inset-y-0 lg:left-0 lg:h-screen lg:z-40 ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        <div className="flex items-center justify-between gap-2 px-4 h-16 border-b border-amber-900/50">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-stone-950 flex items-center justify-center shrink-0 shadow-sm">
              <Croissant className="w-5 h-5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="font-bold text-sm tracking-tight text-white truncate">
                  {shopProfile.name}
                </p>
                <p className="text-[11px] text-amber-300/80 truncate">
                  {t("appSubtitle")}
                </p>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="p-1.5 rounded-lg text-amber-200/80 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            aria-label={collapsed ? t("expandSidebar") : t("collapseSidebar")}
            title={collapsed ? t("expandSidebar") : t("collapseSidebar")}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1.5">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? t(item.labelKey) : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "bg-amber-500 text-stone-950 font-semibold shadow-sm"
                    : "text-amber-100/80 hover:bg-white/10 hover:text-white"
                } ${collapsed ? "justify-center" : ""}`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {!collapsed && (
                  <span className="truncate">{t(item.labelKey)}</span>
                )}
              </Link>
            );
          })}
        </nav>

      </aside>

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 pb-20 md:pb-0 ${
          collapsed ? "lg:ml-20" : "lg:ml-64"
        }`}
      >
        {/* Print-only Executive Header */}
        <div className="hidden print:block border-b-2 border-stone-800 pb-3 mb-4 px-4 pt-2">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-stone-900">
                {shopProfile.name} — {t("dailyOperationsReport")}
              </h1>
              <p className="text-xs text-stone-600">{t(currentNav.titleKey)}</p>
            </div>
            <p className="text-xs font-medium text-stone-700">
              {t("printed")}: {todayDisplay}
            </p>
          </div>
        </div>

        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-stone-200/80 px-4 sm:px-6 py-3 print:hidden">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="md:hidden w-8 h-8 rounded-lg bg-secondary text-amber-400 flex items-center justify-center shrink-0">
                <Croissant className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-xl font-bold text-stone-900 truncate">
                  {t(currentNav.titleKey)}
                </h1>
                <p className="text-xs text-stone-500 truncate hidden sm:block">
                  {t(currentNav.subKey)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-100 border border-stone-200/80 text-xs">
                <span className="font-semibold text-stone-800 truncate max-w-[120px]">
                  {currentUser.name}
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 font-semibold text-[10px]">
                  {t(ROLE_LABEL_KEYS[currentUser.role] || "roleOwner")}
                </span>
              </div>
              <span className="hidden lg:inline-flex items-center px-2.5 py-1 rounded-lg bg-amber-100/80 text-amber-900 text-xs font-medium border border-amber-200/80">
                {todayDisplay}
              </span>
              <button
                type="button"
                onClick={() => setLanguage(language === "en" ? "bn" : "en")}
                title="Switch Language (English / বাংলা)"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white border border-stone-300 text-stone-700 hover:bg-stone-50 transition-colors"
              >
                <Languages className="w-3.5 h-3.5" />
                <span>{language === "en" ? "বাংলা" : "EN"}</span>
              </button>
              {currentUser.role === "OWNER" && (
                <>
                  <button
                    type="button"
                    onClick={openSettings}
                    title={t("bakeryProfileSettings")}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-stone-300 text-stone-700 hover:bg-stone-50 transition-colors"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{t("settings")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetOpen(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{t("resetDemoData")}</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-stone-300 text-stone-700 hover:bg-stone-50 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t("print")}</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title={t("logout")}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-stone-300 text-stone-700 hover:bg-stone-100 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t("logout")}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Global Toast Notification */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`fixed top-16 right-4 left-4 sm:left-auto z-50 flex items-center justify-between gap-3 text-xs sm:text-sm font-medium px-4 py-3 rounded-xl shadow-lg print:hidden ${
              toast.type === "error"
                ? "bg-rose-900 text-white"
                : "bg-emerald-900 text-white"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {toast.type === "error" ? (
                <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              )}
              <span className="truncate">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={clearToast}
              className="p-0.5 rounded hover:bg-white/10 text-white/80 hover:text-white shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 py-5 max-w-7xl w-full mx-auto">
          {mounted ? (
            children
          ) : (
            <div className="space-y-4 animate-pulse">
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                {[...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className="h-24 rounded-2xl bg-stone-200/70"
                  />
                ))}
              </div>
              <div className="h-64 rounded-2xl bg-stone-200/60" />
            </div>
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] print:hidden"
      >
        <div
          className="grid h-16"
          style={{
            gridTemplateColumns: `repeat(${visibleNavItems.length || 1}, minmax(0, 1fr))`,
          }}
        >
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active
                    ? "text-amber-700 font-semibold bg-amber-50/70"
                    : "text-stone-500 hover:text-stone-800"
                }`}
              >
                <Icon
                  className={`w-5 h-5 ${
                    active ? "text-amber-700" : "text-stone-500"
                  }`}
                />
                <span>{t(item.mobileLabelKey)}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Reset Demo Data Confirmation Modal */}
      <Modal
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title={t("resetModalTitle")}
        subtitle={t("resetModalSub")}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-stone-600">{t("resetModalBody")}</p>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-300 text-stone-700 hover:bg-stone-50"
            >
              {t("cancel")}
            </button>
            <button
              type="button"
              onClick={handleConfirmReset}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700"
            >
              {t("yesReset")}
            </button>
          </div>
        </div>
      </Modal>
      {/* Bakery Profile Settings Modal */}
      <Modal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title={t("bakeryProfileSettings")}
        subtitle={t("bakeryProfileSub")}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              {t("bakeryName")}
            </label>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              {t("tagline")}
            </label>
            <input
              type="text"
              value={profileTagline}
              onChange={(e) => setProfileTagline(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                {t("address")}
              </label>
              <input
                type="text"
                value={profileAddress}
                onChange={(e) => setProfileAddress(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                {t("phone")}
              </label>
              <input
                type="text"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              {t("languagePreference")}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                  language === "en"
                    ? "bg-secondary text-white border-secondary"
                    : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100"
                }`}
              >
                English (EN)
              </button>
              <button
                type="button"
                onClick={() => setLanguage("bn")}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                  language === "bn"
                    ? "bg-secondary text-white border-secondary"
                    : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100"
                }`}
              >
                বাংলা (Bangla)
              </button>
            </div>
          </div>
          <div className="pt-3 border-t border-stone-200 space-y-2">
            <label className="block text-xs font-semibold text-stone-700">
              {t("backupAndExport")}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100"
              >
                <Download className="w-3.5 h-3.5" />
                {t("exportJsonBackup")}
              </button>
              <label className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-stone-50 text-stone-700 border border-stone-300 hover:bg-stone-100 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {t("importJsonBackup")}
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportJson}
                  className="hidden"
                />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleExportSalesCsv}
                className="py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-white border border-stone-300 text-stone-700 hover:bg-stone-50"
              >
                {t("exportSalesCsv")}
              </button>
              <button
                type="button"
                onClick={handleExportStockCsv}
                className="py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-white border border-stone-300 text-stone-700 hover:bg-stone-50"
              >
                {t("exportStockCsv")}
              </button>
              <button
                type="button"
                onClick={handleExportStaffCsv}
                className="py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-white border border-stone-300 text-stone-700 hover:bg-stone-50"
              >
                {t("exportStaffCsv")}
              </button>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-300 text-stone-700"
            >
              {t("cancel")}
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-sm font-bold bg-secondary text-white hover:bg-stone-800"
            >
              {t("saveProfile")}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
