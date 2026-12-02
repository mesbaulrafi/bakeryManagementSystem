"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  createInitialBakeryData,
  getRelativeDate,
} from "@/data/bakeryMockData";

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

export const useBakeryStore = create(
  persist(
    (set, get) => ({
      ...initialData,
      salarySettlements: [],
      shopProfile: defaultShopProfile,
      language: "en",
      _hasHydrated: false,
      toast: null,

      setHasHydrated: (state) => set({ _hasHydrated: state }),
      showToast: (message, type = "success") =>
        set({ toast: { id: Date.now(), message, type } }),
      clearToast: () => set({ toast: null }),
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

      resetDemoData: () => {
        const fresh = createInitialBakeryData();
        set({
          rawMaterials: fresh.rawMaterials,
          materialLogs: fresh.materialLogs,
          products: fresh.products,
          productionLogs: fresh.productionLogs,
          wastageLogs: fresh.wastageLogs,
          doughRecipes: fresh.doughRecipes,
          dailyDoughLogs: fresh.dailyDoughLogs,
          staff: fresh.staff,
          shops: fresh.shops,
          sales: fresh.sales,
          dailyExpenses: fresh.dailyExpenses,
          salarySettlements: [],
          shopProfile: defaultShopProfile,
          language: "en",
        });
      },

      // Wholesale Shops & Sales Baki actions
      addShop: ({ shopName, proprietorName, phone, area }) => {
        const newShop = {
          id: `shop-${Date.now()}`,
          shopName: shopName.trim(),
          proprietorName: proprietorName?.trim() || "",
          phone: phone?.trim() || "N/A",
          area: area?.trim() || "",
        };
        set((state) => ({
          shops: [...(state.shops || []), newShop],
        }));
        return newShop;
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
      toggleStaffAttendance: (staffId, day) => {
        const workingDays = ["sat", "sun", "mon", "tue", "wed", "thu"];
        if (!workingDays.includes(day)) return;
        set((state) => ({
          staff: state.staff.map((worker) => {
            if (worker.id !== staffId) return worker;
            const attendance = {
              sat: true,
              sun: true,
              mon: true,
              tue: true,
              wed: true,
              thu: true,
              fri: false,
              ...(worker.weeklyAttendance || {}),
            };
            attendance[day] = !attendance[day];
            return {
              ...worker,
              weeklyAttendance: { ...attendance, fri: false },
            };
          }),
        }));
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

      settleStaffWeeklySalary: (staffId) => {
        const worker = get().staff.find((w) => w.id === staffId);
        if (!worker) return null;

        const presentDays = getStaffPresentDays(worker);
        const grossEarned =
          Number(worker.dailySalary || 0) * presentDays;
        const advanceDeducted = getStaff7DayAdvanceTotal(worker);
        const advancePayments = worker.advancesLast7Days || [];
        const netPaid = grossEarned - advanceDeducted;

        const settlement = {
          id: `settle-${Date.now()}`,
          staffId: worker.id,
          staffName: worker.name,
          role: worker.role,
          date: getRelativeDate(0),
          presentDays,
          grossEarned,
          advanceDeducted,
          advancePayments,
          netPaid,
        };

        set((state) => ({
          salarySettlements: [settlement, ...(state.salarySettlements || [])],
          staff: state.staff.map((w) =>
            w.id === staffId
              ? {
                  ...w,
                  weeklyAttendance: {
                    sat: false,
                    sun: false,
                    mon: false,
                    tue: false,
                    wed: false,
                    thu: false,
                    fri: false,
                  },
                  advancesLast7Days: [],
                }
              : w
          ),
        }));

        return settlement;
      },

      giveStaffAdvance: (staffId, { amount, date, note }) => {
        const amt = Number(amount || 0);
        if (amt <= 0) return;

        const newAdv = {
          id: `adv-${Date.now()}`,
          date: date || getRelativeDate(0),
          amount: amt,
          note: note?.trim() || "Cash advance",
        };

        set((state) => ({
          staff: state.staff.map((worker) =>
            worker.id === staffId
              ? {
                  ...worker,
                  advancesLast7Days: [newAdv, ...(worker.advancesLast7Days || [])],
                }
              : worker
          ),
        }));
      },

      // Raw Materials & Finished Products actions
      stockInMaterial: ({ materialId, quantity, cost, date, note }) => {
        const qty = Number(quantity || 0);
        const totalCost = Number(cost || 0);
        if (qty <= 0) return;

        const mat = get().rawMaterials.find((m) => m.id === materialId);
        if (!mat) return;

        const newLog = {
          id: `ml-${Date.now()}`,
          materialId: mat.id,
          materialName: mat.name,
          type: "IN",
          quantity: qty,
          unit: mat.unit,
          cost: totalCost,
          date: date || getRelativeDate(0),
          note: note?.trim() || "Raw material purchase",
        };

        set((state) => ({
          rawMaterials: state.rawMaterials.map((m) =>
            m.id === materialId
              ? {
                  ...m,
                  currentStock: Number((m.currentStock + qty).toFixed(2)),
                  unitPrice:
                    qty > 0 && totalCost > 0
                      ? Math.round(totalCost / qty)
                      : m.unitPrice,
                }
              : m
          ),
          materialLogs: [newLog, ...state.materialLogs],
        }));
      },

      stockOutMaterial: ({ materialId, quantity, date, note }) => {
        const qty = Number(quantity || 0);
        if (qty <= 0) return { ok: false, error: "Quantity must be greater than 0." };

        const mat = get().rawMaterials.find((m) => m.id === materialId);
        if (!mat) return { ok: false, error: "Material not found." };
        if (qty > mat.currentStock) {
          return {
            ok: false,
            error: `Cannot deduct ${qty} ${mat.unit}. Only ${mat.currentStock} ${mat.unit} in stock.`,
          };
        }

        const newLog = {
          id: `ml-${Date.now()}`,
          materialId: mat.id,
          materialName: mat.name,
          type: "OUT",
          quantity: qty,
          unit: mat.unit,
          cost: Math.round(qty * Number(mat.unitPrice || 0)),
          date: date || getRelativeDate(0),
          note: note?.trim() || "Kitchen production usage",
        };

        set((state) => ({
          rawMaterials: state.rawMaterials.map((m) =>
            m.id === materialId
              ? {
                  ...m,
                  currentStock: Math.max(
                    0,
                    Number((m.currentStock - qty).toFixed(2))
                  ),
                }
              : m
          ),
          materialLogs: [newLog, ...state.materialLogs],
        }));

        return { ok: true };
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
      addDoughRecipe: ({ name, category, ingredients }) => {
        const cleanIngredients = (ingredients || [])
          .filter((i) => i.materialId && Number(i.quantity) > 0)
          .map((i) => ({
            materialId: i.materialId,
            quantity: Number(i.quantity),
          }));
        if (!name.trim() || cleanIngredients.length === 0) return;

        const newRecipe = {
          id: `dr-${Date.now()}`,
          name: name.trim(),
          category: category?.trim() || "Bread & Ruti",
          ingredients: cleanIngredients,
        };
        set((state) => ({
          doughRecipes: [...(state.doughRecipes || []), newRecipe],
        }));
      },

      updateDoughRecipe: (id, { name, category, ingredients }) => {
        const cleanIngredients = (ingredients || [])
          .filter((i) => i.materialId && Number(i.quantity) > 0)
          .map((i) => ({
            materialId: i.materialId,
            quantity: Number(i.quantity),
          }));
        if (!name.trim() || cleanIngredients.length === 0) return;

        set((state) => ({
          doughRecipes: (state.doughRecipes || []).map((r) =>
            r.id === id
              ? {
                  ...r,
                  name: name.trim(),
                  category: category?.trim() || r.category,
                  ingredients: cleanIngredients,
                }
              : r
          ),
        }));
      },

      deleteDoughRecipe: (id) => {
        set((state) => ({
          doughRecipes: (state.doughRecipes || []).filter((r) => r.id !== id),
        }));
      },

      confirmDoughBatch: ({ date, entries }) => {
        const activeEntries = (entries || []).filter(
          (e) => Number(e.batchCount) > 0
        );
        if (activeEntries.length === 0) {
          return { ok: false, error: "Select at least 1 dough batch." };
        }

        const state = get();
        const recipes = state.doughRecipes || [];
        const rawMaterials = state.rawMaterials || [];

        const usageMap = new Map();
        const cleanEntries = [];
        let totalBatchCount = 0;

        for (const entry of activeEntries) {
          const recipe = recipes.find((r) => r.id === entry.recipeId);
          if (!recipe) continue;
          const count = Number(entry.batchCount);
          totalBatchCount += count;
          cleanEntries.push({
            recipeId: recipe.id,
            recipeName: recipe.name,
            batchCount: count,
          });
          for (const ing of recipe.ingredients) {
            const prev = usageMap.get(ing.materialId) || 0;
            usageMap.set(
              ing.materialId,
              Number((prev + ing.quantity * count).toFixed(2))
            );
          }
        }

        if (cleanEntries.length === 0) {
          return { ok: false, error: "No valid dough recipes selected." };
        }

        const totalMaterialsUsed = [];
        let grandTotalCost = 0;

        for (const [materialId, totalQty] of usageMap.entries()) {
          const mat = rawMaterials.find((m) => m.id === materialId);
          if (!mat) {
            return { ok: false, error: `Raw material ${materialId} not found.` };
          }
          if (totalQty > mat.currentStock) {
            return {
              ok: false,
              error: `Insufficient ${mat.name}: need ${totalQty} ${mat.unit}, available ${mat.currentStock} ${mat.unit}.`,
            };
          }
          const totalCost = Math.round(totalQty * Number(mat.unitPrice || 0));
          grandTotalCost += totalCost;
          totalMaterialsUsed.push({
            materialId: mat.id,
            name: mat.name,
            unit: mat.unit,
            totalQty,
            totalCost,
          });
        }

        const logDate = date || getRelativeDate(0);
        const newDoughLog = {
          id: `dl-${Date.now()}`,
          date: logDate,
          entries: cleanEntries,
          totalMaterialsUsed,
          totalBatchCount,
          grandTotalCost,
        };

        const newOutLogs = totalMaterialsUsed.map((u, idx) => ({
          id: `ml-dough-${Date.now()}-${idx}`,
          materialId: u.materialId,
          materialName: u.name,
          type: "OUT",
          quantity: u.totalQty,
          unit: u.unit,
          cost: u.totalCost,
          date: logDate,
          note: "Dough Production (খামিরের কাজ)",
        }));

        set((prev) => ({
          rawMaterials: prev.rawMaterials.map((m) => {
            const used = usageMap.get(m.id);
            if (!used) return m;
            return {
              ...m,
              currentStock: Math.max(
                0,
                Number((m.currentStock - used).toFixed(2))
              ),
            };
          }),
          materialLogs: [...newOutLogs, ...(prev.materialLogs || [])],
          dailyDoughLogs: [newDoughLog, ...(prev.dailyDoughLogs || [])],
        }));

        return { ok: true, log: newDoughLog };
      },
    }),
    {
      name: "bd-bakery-management-storage",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state?.staff) {
          const workingDays = ["sat", "sun", "mon", "tue", "wed", "thu"];
          state.setState({
            staff: state.staff.map((worker) => {
              if (worker.weeklyAttendance) {
                return { ...worker, weeklyAttendance: { ...worker.weeklyAttendance, fri: false } };
              }
              const presentCount = Math.min(
                6,
                Math.max(0, Number(worker.presentDaysLast7 || 0))
              );
              const weeklyAttendance = workingDays.reduce(
                (attendance, day, index) => ({
                  ...attendance,
                  [day]: index < presentCount,
                }),
                { fri: false }
              );
              const { presentDaysLast7, ...migratedWorker } = worker;
              return { ...migratedWorker, weeklyAttendance };
            }),
          });
        }
        state?.setHasHydrated(true);
      },
    }
  )
);
