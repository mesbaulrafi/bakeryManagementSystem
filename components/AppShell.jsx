"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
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
} from "lucide-react";
import { useBakeryStore } from "@/store/useBakeryStore";
import { formatLocalDate } from "@/data/bakeryMockData";
import Modal from "@/components/Modal";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Dashboard",
    labelBn: "ড্যাশবোর্ড",
    mobileLabel: "Home",
    mobileLabelBn: "হোম",
    icon: LayoutDashboard,
    title: "Owner Dashboard",
    titleBn: "মালিকের ড্যাশবোর্ড",
    subtitle: "Daily sales, baki, low stock & shift overview",
  },
  {
    href: "/sales",
    label: "Sales & Due",
    labelBn: "বিক্রয় ও বাকি",
    mobileLabel: "Sales",
    mobileLabelBn: "বিক্রয়",
    icon: ShoppingBag,
    title: "Sales Billing & Customer Due",
    titleBn: "বিক্রয় বিল ও কাস্টমার বাকি",
    subtitle: "POS order entry, baki ledger & due collection",
  },
  {
    href: "/manpower",
    label: "Manpower",
    labelBn: "স্টাফ ও বেতন",
    mobileLabel: "Staff",
    mobileLabelBn: "স্টাফ",
    icon: Users,
    title: "Manpower & 7-Day Advance",
    titleBn: "স্টাফ শিফট ও ৭-দিনের অ্যাডভান্স",
    subtitle: "Duty shifts, daily attendance & weekly advance settlement",
  },
  {
    href: "/stock",
    label: "Stock & Raw",
    labelBn: "কাঁচামাল ও স্টক",
    mobileLabel: "Stock",
    mobileLabelBn: "স্টক",
    icon: Package,
    title: "Raw Materials & Product Stock",
    titleBn: "কাঁচামাল ও রেডি পণ্য স্টক",
    subtitle: "Daily material purchases, kitchen usage & ready batches",
  },
  {
    href: "/dough",
    label: "Dough / খামির",
    labelBn: "খামিরের কাজ",
    mobileLabel: "Dough",
    mobileLabelBn: "খামির",
    icon: Wheat,
    title: "Dough Batch & Recipe Management",
    titleBn: "খামিরের কাজ ও রেসিপি ম্যানেজমেন্ট",
    subtitle: "Morning batch planning, auto stock deduction & recipe formulas",
  },
  {
    href: "/expenses",
    label: "Cashbook",
    labelBn: "খরচ ও ক্যাশবুক",
    mobileLabel: "Cash",
    mobileLabelBn: "ক্যাশ",
    icon: WalletCards,
    title: "Daily Expenses & Cashbook",
    titleBn: "দৈনিক খরচ ও হাতের ক্যাশ",
    subtitle: "Gas, electricity, fuel, nasta & today's net cash in hand",
  },
];

export default function AppShell({ children }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const resetDemoData = useBakeryStore((s) => s.resetDemoData);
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

  const currentNav =
    NAV_ITEMS.find((item) => item.href === pathname) || NAV_ITEMS[0];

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
        className={`hidden md:flex flex-col shrink-0 bg-[#2A1A10] text-amber-50 border-r border-amber-950/40 transition-all duration-200 print:hidden ${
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
                  BakeryOps BD (৳)
                </p>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="p-1.5 rounded-lg text-amber-200/80 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "bg-amber-500 text-stone-950 font-semibold shadow-sm"
                    : "text-amber-100/80 hover:bg-white/10 hover:text-white"
                } ${collapsed ? "justify-center" : ""}`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {!collapsed && (
                  <span className="truncate">
                    {language === "bn" ? item.labelBn : item.label}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-amber-900/50 space-y-2">
          <button
            type="button"
            onClick={() => window.print()}
            title="Print Daily Report"
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-amber-100/85 hover:bg-white/10 hover:text-white transition-colors ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <Printer className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Print Report</span>}
          </button>
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            title="Reset Demo Data"
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-200 hover:bg-rose-500/20 hover:text-rose-100 transition-colors ${
              collapsed ? "justify-center" : ""
            }`}
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Reset Demo Data</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        {/* Print-only Executive Header */}
        <div className="hidden print:block border-b-2 border-stone-800 pb-3 mb-4 px-4 pt-2">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-stone-900">
                {shopProfile.name} — Daily Operations Report
              </h1>
              <p className="text-xs text-stone-600">{currentNav.title}</p>
            </div>
            <p className="text-xs font-medium text-stone-700">
              Printed: {todayDisplay}
            </p>
          </div>
        </div>

        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-stone-200/80 px-4 sm:px-6 py-3 print:hidden">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="md:hidden w-8 h-8 rounded-lg bg-[#2A1A10] text-amber-400 flex items-center justify-center shrink-0">
                <Croissant className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-xl font-bold text-stone-900 truncate">
                  {language === "bn" ? currentNav.titleBn : currentNav.title}
                </h1>
                <p className="text-xs text-stone-500 truncate hidden sm:block">
                  {currentNav.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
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
                <span>{language === "en" ? "বাং" : "EN"}</span>
              </button>
              <button
                type="button"
                onClick={openSettings}
                title="Bakery Profile Settings"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-stone-300 text-stone-700 hover:bg-stone-50 transition-colors"
              >
                <Settings className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Settings</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-stone-300 text-stone-700 hover:bg-stone-50 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Print</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Demo Data</span>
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
        <div className="grid grid-cols-6 h-16">
          {NAV_ITEMS.map((item) => {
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
                <span>
                  {language === "bn" ? item.mobileLabelBn : item.mobileLabel}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Reset Demo Data Confirmation Modal */}
      <Modal
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Reset Demo Data?"
        subtitle="This will restore all raw materials, products, staff advances, and sales orders to initial demo values."
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-stone-600">
            Any new orders, baki payments, stock entries, or staff advances you added in this browser will be replaced with the fresh Bangladeshi bakery demo dataset.
          </p>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-300 text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmReset}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700"
            >
              Yes, Reset Demo Data
            </button>
          </div>
        </div>
      </Modal>
      {/* Bakery Profile Settings Modal */}
      <Modal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title="Bakery Profile Settings"
        subtitle="Customize your bakery name, tagline, address & phone for memos and reports."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Bakery Name *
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
              Tagline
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
                Address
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
                Phone
              </label>
              <input
                type="text"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-300 text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-sm font-bold bg-[#2A1A10] text-white hover:bg-stone-800"
            >
              Save Profile
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
