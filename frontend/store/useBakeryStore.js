"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  createInitialBakeryData,
  getRelativeDate,
} from "@/data/bakeryMockData";
import { apiRequest } from "@/lib/api";

function normalizeIds(items) {
  if (!Array.isArray(items)) return [];
  return items.map((item) =>
    item && item._id && !item.id ? { ...item, id: item._id } : item
  );
}

function extractDbPayload(state) {
  return {
    rawMaterials: state.rawMaterials,
    materialLogs: state.materialLogs,
    products: state.products,
    productionLogs: state.productionLogs,
    wastageLogs: state.wastageLogs,
    doughRecipes: state.doughRecipes,
    dailyDoughLogs: state.dailyDoughLogs,
    staff: state.staff,
    salarySettlements: state.salarySettlements,
    shops: state.shops,
    sales: state.sales,
    dailyExpenses: state.dailyExpenses,
    shopProfile: state.shopProfile,
  };
}

export function isWithinLast7Days(dateStr) {
  if (!dateStr) return false;
  const minDate = getRelativeDate(6);
  const maxDate = getRelativeDate(0);
  return dateStr >= minDate && dateStr <= maxDate;
}

export function getStaff7DayAdvanceTotal(staffMember) {
  return (staffMember?.advancesLast7Days || [])
    .filter((adv) => isWithinLast7Days(adv.date))
    .reduce((sum, adv) => sum + Number(adv.amount || 0), 0);
}

export function getStaffPresentDays(staffMember) {
  const attendance = staffMember?.weeklyAttendance;
  if (!attendance) {
    return Math.min(
      6,
      Math.max(0, Number(staffMember?.presentDaysLast7 || 0))
    );
  }
  return ["sat", "sun", "mon", "tue", "wed", "thu"].reduce(
    (count, day) => count + (attendance[day] === true ? 1 : 0),
    0
  );
}

export function formatBDT(amount) {
  const num = Number(amount || 0);
  return `৳${num.toLocaleString("en-BD", {
    minimumFractionDigits: num % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function getCashReceivedForDate(sales, targetDate) {
  return (sales || []).reduce((sum, sale) => {
    if (Array.isArray(sale.paymentHistory) && sale.paymentHistory.length > 0) {
      const paidOnDate = sale.paymentHistory
        .filter((p) => p.date === targetDate)
        .reduce((pSum, p) => pSum + Number(p.amount || 0), 0);
      return sum + paidOnDate;
    }
    return sale.date === targetDate ? sum + Number(sale.paidAmount || 0) : sum;
  }, 0);
}

const initialData = createInitialBakeryData();

const defaultShopProfile = {
  name: "Sonar Bangla Bakery",
  tagline: "Fresh Bread, Cakes & Confectionery",
  address: "Dhaka, Bangladesh",
  phone: "01700-000000",
};

const initialToken =
  typeof window !== "undefined"
    ? window.localStorage.getItem("bakery_auth_token")
    : null;

const initialUser = (() => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("bakery_current_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
})();

export const useBakeryStore = create(
  persist(
    (set, get) => ({
      ...initialData,
      salarySettlements: [],
      shopProfile: defaultShopProfile,
      language: "en",
      token: initialToken,
      currentUser: initialUser,
      _hasHydrated: false,
      isLoading: false,
      error: null,
      toast: null,

      setHasHydrated: (state) => set({ _hasHydrated: state }),
      showToast: (message, type = "success") =>
        set({ toast: { id: Date.now(), message, type } }),
      clearToast: () => set({ toast: null }),

      login: async (identifier, password) => {
        set({ isLoading: true, error: null });
        try {
          const res = await apiRequest("/auth/login", {
            method: "POST",
            body: JSON.stringify({ email: identifier, identifier, password }),
          });
          const token = res.token || res.data?.token;
          const user = res.user || res.data?.user;
          if (!token || !user) {
            throw new Error(res.message || res.error || "Invalid login response from server.");
          }
          if (typeof window !== "undefined") {
            window.localStorage.setItem("bakery_auth_token", token);
            window.localStorage.setItem("bakery_current_user", JSON.stringify(user));
          }
          set({ token, currentUser: user, isLoading: false, error: null });
          // Kick off role-permitted data fetch without blocking navigation
          get().fetchAllData();
          return { ok: true, user };
        } catch (err) {
          const message = err?.message || "Login failed.";
          set({ isLoading: false, error: message });
          return { ok: false, error: message };
        }
      },

      register: async ({ name, email, phone, role, password }) => {
        set({ isLoading: true, error: null });
        try {
          const res = await apiRequest("/auth/register", {
            method: "POST",
            body: JSON.stringify({ name, email, phone, role, password }),
          });
          const token = res?.token || res?.data?.token;
          const user = res?.user || res?.data?.user;
          if (!token || !user) {
            throw new Error(
              res?.message || res?.error || "Invalid registration response from server."
            );
          }
          if (typeof window !== "undefined") {
            window.localStorage.setItem("bakery_auth_token", token);
            window.localStorage.setItem("bakery_current_user", JSON.stringify(user));
          }
          set({ token, currentUser: user, isLoading: false, error: null });
          get().fetchAllData();
          return { ok: true, user };
        } catch (err) {
          const message = err?.message || "Registration failed.";
          set({ isLoading: false, error: message });
          return { ok: false, error: message };
        }
      },

      logout: () => {
        if (typeof window !== "undefined") {
          window.localStorage.removeItem("bakery_auth_token");
          window.localStorage.removeItem("bakery_current_user");
        }
        set({ token: null, currentUser: null, error: null });
      },

      fetchAllData: async () => {
        const role = get().currentUser?.role;
        set({ isLoading: true, error: null });
        try {
          if (role === "HEAD_BAKER") {
            const [doughRes, stockRes] = await Promise.allSettled([
              apiRequest("/dough"),
              apiRequest("/stock"),
            ]);
            const doughData =
              doughRes.status === "fulfilled" ? doughRes.value?.data || doughRes.value : {};
            const stockData =
              stockRes.status === "fulfilled" ? stockRes.value?.data || stockRes.value : {};
            set((prev) => ({
              doughRecipes: normalizeIds(doughData.doughRecipes ?? prev.doughRecipes),
              dailyDoughLogs: normalizeIds(doughData.dailyDoughLogs ?? prev.dailyDoughLogs),
              rawMaterials: normalizeIds(stockData.rawMaterials ?? prev.rawMaterials),
              materialLogs: normalizeIds(stockData.materialLogs ?? prev.materialLogs),
              products: normalizeIds(stockData.products ?? prev.products),
              productionLogs: normalizeIds(stockData.productionLogs ?? prev.productionLogs),
              wastageLogs: normalizeIds(stockData.wastageLogs ?? prev.wastageLogs),
              _hasHydrated: true,
              isLoading: false,
              error: null,
            }));
            return { ok: true };
          }

          if (role === "MANAGER") {
            const [salesRes, shopsRes, stockRes] = await Promise.allSettled([
              apiRequest("/sales"),
              apiRequest("/shops"),
              apiRequest("/stock"),
            ]);
            const salesData =
              salesRes.status === "fulfilled" ? salesRes.value?.data || salesRes.value : {};
            const shopsData =
              shopsRes.status === "fulfilled" ? shopsRes.value?.data || shopsRes.value : {};
            const stockData =
              stockRes.status === "fulfilled" ? stockRes.value?.data || stockRes.value : {};
            set((prev) => ({
              sales: normalizeIds(Array.isArray(salesData) ? salesData : salesData.sales ?? prev.sales),
              shops: normalizeIds(Array.isArray(shopsData) ? shopsData : shopsData.shops ?? prev.shops),
              rawMaterials: normalizeIds(stockData.rawMaterials ?? prev.rawMaterials),
              materialLogs: normalizeIds(stockData.materialLogs ?? prev.materialLogs),
              products: normalizeIds(stockData.products ?? prev.products),
              productionLogs: normalizeIds(stockData.productionLogs ?? prev.productionLogs),
              wastageLogs: normalizeIds(stockData.wastageLogs ?? prev.wastageLogs),
              _hasHydrated: true,
              isLoading: false,
              error: null,
            }));
            return { ok: true };
          }

          const res = await apiRequest("/bakery");
          const data = res.data || {};
          set({
            rawMaterials: normalizeIds(data.rawMaterials),
            materialLogs: normalizeIds(data.materialLogs),
            products: normalizeIds(data.products),
            productionLogs: normalizeIds(data.productionLogs),
            wastageLogs: normalizeIds(data.wastageLogs),
            doughRecipes: normalizeIds(data.doughRecipes),
            dailyDoughLogs: normalizeIds(data.dailyDoughLogs),
            staff: normalizeIds(data.staff),
            salarySettlements: normalizeIds(data.salarySettlements),
            shops: normalizeIds(data.shops),
            sales: normalizeIds(data.sales),
            dailyExpenses: normalizeIds(data.dailyExpenses),
            shopProfile: data.shopProfile || defaultShopProfile,
            _hasHydrated: true,
            isLoading: false,
            error: null,
          });
          return { ok: true };
        } catch (err) {
          set({
            isLoading: false,
            error: err.message || "Failed to load bakery data",
            _hasHydrated: true,
          });
          return { ok: false, error: err.message };
        }
      },

      syncToBackend: async () => {
        try {
          const payload = extractDbPayload(get());
          await apiRequest("/bakery", {
            method: "POST",
            body: JSON.stringify({ action: "restore", data: payload }),
          });
        } catch (err) {
          set({ error: err.message || "Failed to sync changes" });
        }
      },
      updateShopProfile: (profile) =>
        set((state) => ({
          shopProfile: { ...state.shopProfile, ...profile },
        })),
      setLanguage: (language) => set({ language }),
      importBackupData: (data) => {
        if (!data || typeof data !== "object") return false;
        set((state) => ({
          rawMaterials: Array.isArray(data.rawMaterials) ? data.rawMaterials : state.rawMaterials,
          materialLogs: Array.isArray(data.materialLogs) ? data.materialLogs : state.materialLogs,
          products: Array.isArray(data.products) ? data.products : state.products,
          productionLogs: Array.isArray(data.productionLogs) ? data.productionLogs : state.productionLogs,
          wastageLogs: Array.isArray(data.wastageLogs) ? data.wastageLogs : state.wastageLogs,
          doughRecipes: Array.isArray(data.doughRecipes) ? data.doughRecipes : state.doughRecipes,
          dailyDoughLogs: Array.isArray(data.dailyDoughLogs) ? data.dailyDoughLogs : state.dailyDoughLogs,
          staff: Array.isArray(data.staff)
            ? data.staff.map((worker) => ({
                ...worker,
                weeklyAttendance: worker.weeklyAttendance || {
                  sat: true,
                  sun: true,
                  mon: true,
                  tue: true,
                  wed: true,
                  thu: true,
                  fri: false,
                },
              }))
            : state.staff,
          shops: Array.isArray(data.shops) ? data.shops : state.shops,
          sales: Array.isArray(data.sales) ? data.sales : state.sales,
          dailyExpenses: Array.isArray(data.dailyExpenses) ? data.dailyExpenses : state.dailyExpenses,
          salarySettlements: Array.isArray(data.salarySettlements) ? data.salarySettlements : state.salarySettlements,
          shopProfile: data.shopProfile && typeof data.shopProfile === "object" ? data.shopProfile : state.shopProfile,
          language: data.language === "bn" || data.language === "en" ? data.language : state.language,
        }));
        return true;
      },

      resetDemoData: async () => {
        try {
          const res = await apiRequest("/bakery", {
            method: "POST",
            body: JSON.stringify({ action: "reset" }),
          });
          const fresh = res.data || createInitialBakeryData();
          set({
            rawMaterials: normalizeIds(fresh.rawMaterials),
            materialLogs: normalizeIds(fresh.materialLogs),
            products: normalizeIds(fresh.products),
            productionLogs: normalizeIds(fresh.productionLogs),
            wastageLogs: normalizeIds(fresh.wastageLogs),
            doughRecipes: normalizeIds(fresh.doughRecipes),
            dailyDoughLogs: normalizeIds(fresh.dailyDoughLogs),
            staff: normalizeIds(fresh.staff),
            shops: normalizeIds(fresh.shops),
            sales: normalizeIds(fresh.sales),
            dailyExpenses: normalizeIds(fresh.dailyExpenses),
            salarySettlements: normalizeIds(fresh.salarySettlements || []),
            shopProfile: fresh.shopProfile || defaultShopProfile,
            language: "en",
          });
          return { ok: true };
        } catch (err) {
          set({ error: err.message });
          return { ok: false, error: err.message };
        }
      },

      // Wholesale Shops & Sales Baki actions
      addShop: async ({ shopName, proprietorName, phone, area }) => {
        try {
          const res = await apiRequest("/shops", {
            method: "POST",
            body: JSON.stringify({ shopName, proprietorName, phone, area }),
          });
          const newShop = res.shop;
          set((state) => ({
            shops: [...(state.shops || []), newShop],
          }));
          return newShop;
        } catch (err) {
          set({ error: err.message });
          return null;
        }
      },

      addSaleOrder: ({
        shopId,
        shopName,
        phone,
        area,
        items,
        discount = 0,
        paidAmount,
        date,
      }) => {
        const cleanItems = items
          .filter((item) => item.productId && Number(item.qty) > 0)
          .map((item) => ({
            productId: item.productId,
            name: item.name,
            qty: Number(item.qty),
            price: Number(item.price),
          }));

        if (cleanItems.length === 0) return { ok: false, error: "Add at least one product." };

        const currentProducts = get().products;
        for (const item of cleanItems) {
          const prod = currentProducts.find((p) => p.id === item.productId);
          if (!prod) {
            return { ok: false, error: `Product ${item.name} not found.` };
          }
          if (item.qty > prod.readyStock) {
            return {
              ok: false,
              error: `Insufficient stock for ${prod.name} (Available: ${prod.readyStock}).`,
            };
          }
        }

        const subtotal = cleanItems.reduce(
          (sum, item) => sum + item.qty * item.price,
          0
        );
        const cleanDiscount = Math.min(
          subtotal,
          Math.max(0, Number(discount || 0))
        );
        const totalBill = Math.max(0, subtotal - cleanDiscount);
        const paid = Math.min(totalBill, Math.max(0, Number(paidAmount || 0)));
        const dueAmount = Math.max(0, totalBill - paid);

        const existingSales = get().sales;
        const maxOrderNum = existingSales.reduce((max, s) => {
          const num = parseInt(String(s.id).replace(/\D/g, ""), 10);
          return Number.isNaN(num) ? max : Math.max(max, num);
        }, 1043);

        const saleDate = date || getRelativeDate(0);
        const newSale = {
          id: `ORD-${maxOrderNum + 1}`,
          shopId: shopId || "",
          shopName: (shopName || "").trim() || "Wholesale Shop",
          phone: (phone || "").trim() || "N/A",
          area: (area || "").trim() || "",
          items: cleanItems,
          subtotal,
          discount: cleanDiscount,
          totalBill,
          paidAmount: paid,
          dueAmount,
          date: saleDate,
          paymentHistory:
            paid > 0
              ? [
                  {
                    id: `pay-${Date.now()}`,
                    date: saleDate,
                    amount: paid,
                    note: dueAmount === 0 ? "Full payment" : "Initial payment",
                  },
                ]
              : [],
        };

        set((state) => ({
          sales: [newSale, ...state.sales],
          products: state.products.map((prod) => {
            const soldQty = cleanItems
              .filter((i) => i.productId === prod.id)
              .reduce((sum, i) => sum + i.qty, 0);
            if (soldQty <= 0) return prod;
            return {
              ...prod,
              readyStock: Math.max(0, prod.readyStock - soldQty),
            };
          }),
        }));

        return { ok: true, sale: newSale };
      },

      collectSaleDue: (saleId, collectAmount, paymentDate, note) => {
        const amount = Number(collectAmount || 0);
        if (amount <= 0) return;

        const payDate = paymentDate || getRelativeDate(0);

        set((state) => ({
          sales: state.sales.map((sale) => {
            if (sale.id !== saleId) return sale;
            const applied = Math.min(sale.dueAmount, amount);
            if (applied <= 0) return sale;
            const updatedPaid = sale.paidAmount + applied;
            const updatedDue = Math.max(0, sale.totalBill - updatedPaid);

            const baseHistory = Array.isArray(sale.paymentHistory)
              ? sale.paymentHistory
              : sale.paidAmount > 0
                ? [
                    {
                      id: `pay-init-${sale.id}`,
                      date: sale.date,
                      amount: sale.paidAmount,
                      note: "Initial payment",
                    },
                  ]
                : [];

            return {
              ...sale,
              paidAmount: updatedPaid,
              dueAmount: updatedDue,
              paymentHistory: [
                ...baseHistory,
                {
                  id: `pay-${Date.now()}`,
                  date: payDate,
                  amount: applied,
                  note: note?.trim() || "Baki collection",
                },
              ],
            };
          }),
        }));
      },

      // Manpower, Shifts & 7-Day Advance actions
      toggleStaffAttendance: async (staffId, day) => {
        const workingDays = ["sat", "sun", "mon", "tue", "wed", "thu"];
        if (!workingDays.includes(day)) return;
        try {
          const res = await apiRequest(`/manpower/staff/${staffId}/attendance`, {
            method: "PATCH",
            body: JSON.stringify({ day }),
          });
          set((state) => ({
            staff: state.staff.map((w) => (w.id === staffId ? res.staff : w)),
          }));
        } catch (err) {
          set({ error: err.message });
        }
      },

      updateStaffShift: (staffId, shift) => {
        set((state) => ({
          staff: state.staff.map((worker) =>
            worker.id === staffId ? { ...worker, shift } : worker
          ),
        }));
      },

      updateStaffTask: (staffId, todayTask) => {
        set((state) => ({
          staff: state.staff.map((worker) =>
            worker.id === staffId ? { ...worker, todayTask } : worker
          ),
        }));
      },

      updateStaffPresentDays: (staffId, days) => {
        const workingDays = ["sat", "sun", "mon", "tue", "wed", "thu"];
        const clamped = Math.min(6, Math.max(0, Number(days || 0)));
        set((state) => ({
          staff: state.staff.map((worker) =>
            worker.id === staffId
              ? {
                  ...worker,
                  weeklyAttendance: workingDays.reduce(
                    (attendance, day, index) => ({
                      ...attendance,
                      [day]: index < clamped,
                    }),
                    { fri: false }
                  ),
                }
              : worker
          ),
        }));
      },

      addStaffMember: ({ name, phone, role, shift, todayTask, dailySalary }) => {
        const newWorker = {
          id: `st-${Date.now()}`,
          name: name.trim(),
          phone: phone.trim() || "N/A",
          role,
          shift,
          todayTask: todayTask.trim() || "General Bakery Duty",
          presentToday: true,
          dailySalary: Number(dailySalary || 0),
          weeklyAttendance: { sat: true, sun: true, mon: true, tue: true, wed: true, thu: true, fri: false },
          advancesLast7Days: [],
        };
        set((state) => ({
          staff: [...state.staff, newWorker],
        }));
      },

      updateStaffMember: (staffId, { name, phone, role, dailySalary }) => {
        set((state) => ({
          staff: state.staff.map((w) =>
            w.id === staffId
              ? {
                  ...w,
                  name: name.trim(),
                  phone: phone.trim() || "N/A",
                  role: role || w.role,
                  dailySalary: Math.max(0, Number(dailySalary || 0)),
                }
              : w
          ),
        }));
      },

      deleteStaffMember: (staffId) => {
        set((state) => ({
          staff: state.staff.filter((w) => w.id !== staffId),
        }));
      },

      deleteStaffAdvance: (staffId, advanceId) => {
        set((state) => ({
          staff: state.staff.map((w) =>
            w.id === staffId
              ? {
                  ...w,
                  advancesLast7Days: (w.advancesLast7Days || []).filter(
                    (a) => a.id !== advanceId
                  ),
                }
              : w
          ),
        }));
      },

      settleStaffWeeklySalary: async (staffId) => {
        try {
          const res = await apiRequest("/manpower/settle-week", {
            method: "POST",
            body: JSON.stringify({ staffId }),
          });
          set({
            staff: normalizeIds(res.staff),
            salarySettlements: normalizeIds(res.salarySettlements),
          });
          return res.settlements?.[0] || null;
        } catch (err) {
          set({ error: err.message });
          return null;
        }
      },

      giveStaffAdvance: async (staffId, { amount, date, note }) => {
        const amt = Number(amount || 0);
        if (amt <= 0) return;
        try {
          const res = await apiRequest("/manpower/advance", {
            method: "POST",
            body: JSON.stringify({ staffId, amount: amt, date, note }),
          });
          set((state) => ({
            staff: state.staff.map((w) => (w.id === staffId ? res.staff : w)),
          }));
        } catch (err) {
          set({ error: err.message });
        }
      },

      // Raw Materials & Finished Products actions
      stockInMaterial: async ({ materialId, quantity, cost, date, note }) => {
        const qty = Number(quantity || 0);
        if (qty <= 0) return;
        try {
          const res = await apiRequest("/stock/stock-in", {
            method: "POST",
            body: JSON.stringify({ materialId, qty, cost, date, note }),
          });
          set((state) => ({
            rawMaterials: state.rawMaterials.map((m) =>
              m.id === materialId ? res.material : m
            ),
            materialLogs: [res.log, ...(state.materialLogs || [])],
          }));
        } catch (err) {
          set({ error: err.message });
        }
      },

      stockOutMaterial: async ({ materialId, quantity, date, note }) => {
        const qty = Number(quantity || 0);
        if (qty <= 0) return { ok: false, error: "Quantity must be greater than 0." };
        try {
          const res = await apiRequest("/stock/stock-out", {
            method: "POST",
            body: JSON.stringify({ materialId, qty, date, note }),
          });
          set((state) => ({
            rawMaterials: state.rawMaterials.map((m) =>
              m.id === materialId ? res.material : m
            ),
            materialLogs: [res.log, ...(state.materialLogs || [])],
          }));
          return { ok: true };
        } catch (err) {
          return { ok: false, error: err.message };
        }
      },

      addRawMaterial: ({ name, unit, currentStock, minAlertLevel, unitPrice }) => {
        const newMat = {
          id: `rm-${Date.now()}`,
          name: name.trim(),
          unit: unit.trim() || "kg",
          currentStock: Math.max(0, Number(currentStock || 0)),
          minAlertLevel: Math.max(0, Number(minAlertLevel || 0)),
          unitPrice: Math.max(0, Number(unitPrice || 0)),
        };
        set((state) => ({
          rawMaterials: [...state.rawMaterials, newMat],
        }));
      },

      updateRawMaterial: (id, { name, unit, minAlertLevel, unitPrice }) => {
        set((state) => ({
          rawMaterials: state.rawMaterials.map((m) =>
            m.id === id
              ? {
                  ...m,
                  name: name.trim(),
                  unit: unit.trim() || m.unit,
                  minAlertLevel: Math.max(0, Number(minAlertLevel || 0)),
                  unitPrice: Math.max(0, Number(unitPrice || 0)),
                }
              : m
          ),
        }));
      },

      deleteRawMaterial: (id) => {
        set((state) => ({
          rawMaterials: state.rawMaterials.filter((m) => m.id !== id),
        }));
      },

      addProduct: ({ name, category, price, readyStock, unit }) => {
        const wholesaleRate = Math.max(0, Number(price || 0));
        const newProd = {
          id: `prod-${Date.now()}`,
          name: name.trim(),
          category: category.trim() || "General",
          price: wholesaleRate,
          wholesalePrice: wholesaleRate,
          readyStock: Math.max(0, Number(readyStock || 0)),
          unit: unit.trim() || "pcs",
        };
        set((state) => ({
          products: [...state.products, newProd],
        }));
      },

      updateProduct: (id, { name, category, price, unit }) => {
        const wholesaleRate = Math.max(0, Number(price || 0));
        set((state) => ({
          products: state.products.map((p) =>
            p.id === id
              ? {
                  ...p,
                  name: name.trim(),
                  category: category.trim() || p.category,
                  price: wholesaleRate,
                  wholesalePrice: wholesaleRate,
                  unit: unit.trim() || p.unit,
                }
              : p
          ),
        }));
      },

      deleteProduct: (id) => {
        set((state) => ({
          products: state.products.filter((p) => p.id !== id),
        }));
      },

      addProductProduction: ({ productId, quantity, date, note }) => {
        const qty = Number(quantity || 0);
        if (qty <= 0) return;

        const prod = get().products.find((p) => p.id === productId);
        if (!prod) return;

        const newLog = {
          id: `pl-${Date.now()}`,
          productId: prod.id,
          productName: prod.name,
          quantity: qty,
          unit: prod.unit || "pcs",
          date: date || getRelativeDate(0),
          note: note?.trim() || "Daily baked batch",
        };

        set((state) => ({
          products: state.products.map((p) =>
            p.id === productId ? { ...p, readyStock: p.readyStock + qty } : p
          ),
          productionLogs: [newLog, ...(state.productionLogs || [])],
        }));
      },

      logProductWastage: ({ productId, quantity, date, reason }) => {
        const qty = Number(quantity || 0);
        if (qty <= 0) return { ok: false, error: "Quantity must be greater than 0." };

        const prod = get().products.find((p) => p.id === productId);
        if (!prod) return { ok: false, error: "Product not found." };
        if (qty > prod.readyStock) {
          return {
            ok: false,
            error: `Cannot log ${qty} ${prod.unit}. Only ${prod.readyStock} ${prod.unit} in ready stock.`,
          };
        }

        const newWastage = {
          id: `wl-${Date.now()}`,
          productId: prod.id,
          productName: prod.name,
          quantity: qty,
          unit: prod.unit || "pcs",
          lossValue: qty * Number(prod.price || 0),
          date: date || getRelativeDate(0),
          reason: reason?.trim() || "Damaged / Expired",
        };

        set((state) => ({
          products: state.products.map((p) =>
            p.id === productId
              ? { ...p, readyStock: Math.max(0, p.readyStock - qty) }
              : p
          ),
          wastageLogs: [newWastage, ...(state.wastageLogs || [])],
        }));

        return { ok: true };
      },

      addWastageLoss: ({ itemName, qty, lossAmount, date, note }) => {
        const quantity = Number(qty || 0);
        const amount = Number(lossAmount || 0);
        const cleanName = itemName?.trim();
        if (!cleanName || quantity < 0 || amount <= 0) return false;

        const cleanNote = note?.trim() || "Manually recorded wastage loss";
        const wastage = {
          id: `wl-report-${Date.now()}`,
          itemName: cleanName,
          qty: quantity,
          lossAmount: amount,
          date: date || getRelativeDate(0),
          note: cleanNote,
          productName: cleanName,
          quantity,
          lossValue: amount,
          reason: cleanNote,
        };
        set((state) => ({
          wastageLogs: [wastage, ...(state.wastageLogs || [])],
        }));
        return true;
      },

      addRawMaterial: ({ name, unit, currentStock, minAlertLevel, unitPrice }) => {
        const newMat = {
          id: `rm-${Date.now()}`,
          name: name.trim(),
          unit: unit.trim() || "kg",
          currentStock: Math.max(0, Number(currentStock || 0)),
          minAlertLevel: Math.max(0, Number(minAlertLevel || 0)),
          unitPrice: Math.max(0, Number(unitPrice || 0)),
        };
        set((state) => ({
          rawMaterials: [...state.rawMaterials, newMat],
        }));
      },

      updateRawMaterial: (id, { name, unit, minAlertLevel, unitPrice }) => {
        set((state) => ({
          rawMaterials: state.rawMaterials.map((m) =>
            m.id === id
              ? {
                  ...m,
                  name: name.trim(),
                  unit: unit.trim() || m.unit,
                  minAlertLevel: Math.max(0, Number(minAlertLevel || 0)),
                  unitPrice: Math.max(0, Number(unitPrice || 0)),
                }
              : m
          ),
        }));
      },

      deleteRawMaterial: (id) => {
        set((state) => ({
          rawMaterials: state.rawMaterials.filter((m) => m.id !== id),
        }));
      },

      addProduct: ({ name, category, price, readyStock, unit }) => {
        const wholesaleRate = Math.max(0, Number(price || 0));
        const newProd = {
          id: `prod-${Date.now()}`,
          name: name.trim(),
          category: category.trim() || "General",
          price: wholesaleRate,
          wholesalePrice: wholesaleRate,
          readyStock: Math.max(0, Number(readyStock || 0)),
          unit: unit.trim() || "pcs",
        };
        set((state) => ({
          products: [...state.products, newProd],
        }));
      },

      updateProduct: (id, { name, category, price, unit }) => {
        const wholesaleRate = Math.max(0, Number(price || 0));
        set((state) => ({
          products: state.products.map((p) =>
            p.id === id
              ? {
                  ...p,
                  name: name.trim(),
                  category: category.trim() || p.category,
                  price: wholesaleRate,
                  wholesalePrice: wholesaleRate,
                  unit: unit.trim() || p.unit,
                }
              : p
          ),
        }));
      },

      deleteProduct: (id) => {
        set((state) => ({
          products: state.products.filter((p) => p.id !== id),
        }));
      },

      // Daily Other Expenses / Cashbook actions
      addDailyExpense: ({ category, amount, date, note }) => {
        const amt = Number(amount || 0);
        if (amt <= 0) return;
        const newExp = {
          id: `exp-${Date.now()}`,
          category: category || "Packaging & Misc",
          amount: amt,
          date: date || getRelativeDate(0),
          note: note?.trim() || "Daily expense",
        };
        set((state) => ({
          dailyExpenses: [newExp, ...(state.dailyExpenses || [])],
        }));
      },

      deleteDailyExpense: (expenseId) => {
        set((state) => ({
          dailyExpenses: (state.dailyExpenses || []).filter(
            (e) => e.id !== expenseId
          ),
        }));
      },

      // Dough Batch & Recipe Management ("খামিরের কাজ")
      addDoughRecipe: async ({ name, category, ingredients }) => {
        const cleanIngredients = (ingredients || [])
          .filter((i) => i.materialId && Number(i.quantity) > 0)
          .map((i) => ({
            materialId: i.materialId,
            quantity: Number(i.quantity),
          }));
        if (!name.trim() || cleanIngredients.length === 0) return;
        try {
          const res = await apiRequest("/dough/recipes", {
            method: "POST",
            body: JSON.stringify({
              name: name.trim(),
              category: category?.trim() || "Bread & Ruti",
              ingredients: cleanIngredients,
            }),
          });
          set((state) => ({
            doughRecipes: [...(state.doughRecipes || []), res.recipe],
          }));
        } catch (err) {
          set({ error: err.message });
        }
      },

      updateDoughRecipe: async (id, { name, category, ingredients }) => {
        const cleanIngredients = (ingredients || [])
          .filter((i) => i.materialId && Number(i.quantity) > 0)
          .map((i) => ({
            materialId: i.materialId,
            quantity: Number(i.quantity),
          }));
        if (!name.trim() || cleanIngredients.length === 0) return;
        try {
          const res = await apiRequest(`/dough/recipes/${id}`, {
            method: "PATCH",
            body: JSON.stringify({
              name: name.trim(),
              category: category?.trim(),
              ingredients: cleanIngredients,
            }),
          });
          set((state) => ({
            doughRecipes: (state.doughRecipes || []).map((r) =>
              r.id === id ? res.recipe : r
            ),
          }));
        } catch (err) {
          set({ error: err.message });
        }
      },

      deleteDoughRecipe: async (id) => {
        try {
          await apiRequest(`/dough/recipes/${id}`, { method: "DELETE" });
          set((state) => ({
            doughRecipes: (state.doughRecipes || []).filter((r) => r.id !== id),
          }));
        } catch (err) {
          set({ error: err.message });
        }
      },

      confirmDoughBatch: async ({ date, entries }) => {
        const activeEntries = (entries || []).filter(
          (e) => Number(e.batchCount) > 0
        );
        if (activeEntries.length === 0) {
          return { ok: false, error: "Select at least 1 dough batch." };
        }
        try {
          const res = await apiRequest("/dough/confirm", {
            method: "POST",
            body: JSON.stringify({ date, entries: activeEntries }),
          });
          set((prev) => ({
            rawMaterials: normalizeIds(res.rawMaterials),
            materialLogs: [...normalizeIds(res.materialLogs || []), ...(prev.materialLogs || [])],
            dailyDoughLogs: [res.log, ...(prev.dailyDoughLogs || [])],
          }));
          return { ok: true, log: res.log };
        } catch (err) {
          const errorMessage = err?.message || "Failed to confirm dough batch.";
          set({ error: errorMessage });
          return { ok: false, error: errorMessage };
        }
      },
    }),
    {
      name: "bd-bakery-management-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        language: state.language,
        token: state.token,
        currentUser: state.currentUser,
      }),
      onRehydrateStorage: () => (state) => {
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
          if (state) {
            if (savedToken && !state.token) state.token = savedToken;
            if (savedUser && !state.currentUser) state.currentUser = savedUser;
            state.setHasHydrated(true);
          } else {
            useBakeryStore.setState({
              token: savedToken || null,
              currentUser: savedUser || null,
              _hasHydrated: true,
            });
          }
        } else {
          state?.setHasHydrated(true);
        }
      },
    }
  )
);
