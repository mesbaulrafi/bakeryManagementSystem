"use client";

import { useState, useMemo } from "react";
import {
  Plus,
  Trash2,
  Receipt,
  Search,
  CheckCircle2,
  AlertCircle,
  Banknote,
  Printer,
  Store,
} from "lucide-react";
import { useBakeryStore, formatBDT } from "@/store/useBakeryStore";
import { getRelativeDate } from "@/data/bakeryMockData";
import { getTranslator } from "@/data/translations";
import Modal from "@/components/Modal";

export default function SalesPage() {
  const products = useBakeryStore((s) => s.products);
  const shops = useBakeryStore((s) => s.shops) || [];
  const sales = useBakeryStore((s) => s.sales);
  const addShop = useBakeryStore((s) => s.addShop);
  const addSaleOrder = useBakeryStore((s) => s.addSaleOrder);
  const collectSaleDue = useBakeryStore((s) => s.collectSaleDue);
  const showToast = useBakeryStore((s) => s.showToast);
  const shopProfile = useBakeryStore((s) => s.shopProfile) || {
    name: "Sonar Bangla Bakery",
    tagline: "Fresh Bread, Cakes & Confectionery",
    address: "Dhaka, Bangladesh",
    phone: "01700-000000",
  };
  const language = useBakeryStore((s) => s.language) || "en";
  const t = getTranslator(language);

  const getWholesaleRate = (prod) =>
    prod?.wholesalePrice ?? prod?.price ?? 0;

  // Wholesale Delivery Form State
  const [selectedShopId, setSelectedShopId] = useState(shops[0]?.id || "");
  const [showNewShopForm, setShowNewShopForm] = useState(false);
  const [newShopName, setNewShopName] = useState("");
  const [newProprietor, setNewProprietor] = useState("");
  const [newShopPhone, setNewShopPhone] = useState("");
  const [newShopArea, setNewShopArea] = useState("");

  const [orderItems, setOrderItems] = useState(() => [
    {
      productId: products[0]?.id || "prod-1",
      qty: 1,
      price: getWholesaleRate(products[0]),
    },
  ]);
  const [discountInput, setDiscountInput] = useState("");
  const [paidAmountInput, setPaidAmountInput] = useState("");
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  // Ledger Filter & Search
  const [ledgerView, setLedgerView] = useState("orders"); // "orders" | "shops"
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Collect Due Modal State
  const [dueModalSale, setDueModalSale] = useState(null);
  const [collectInput, setCollectInput] = useState("");
  const [collectError, setCollectError] = useState("");

  // Wholesale Delivery Memo Modal State
  const [memoSale, setMemoSale] = useState(null);

  const selectedShop = useMemo(
    () => shops.find((s) => s.id === selectedShopId) || null,
    [shops, selectedShopId]
  );

  // Shop-wise aggregated due summary
  const shopSummaries = useMemo(() => {
    const map = new Map();
    for (const shop of shops) {
      map.set(shop.id, {
        key: shop.id,
        shopId: shop.id,
        shopName: shop.shopName,
        proprietorName: shop.proprietorName,
        phone: shop.phone,
        area: shop.area,
        orderCount: 0,
        totalBill: 0,
        totalPaid: 0,
        totalDue: 0,
        dueOrders: [],
      });
    }

    for (const sale of sales) {
      const name = sale.shopName || sale.customerName || "Wholesale Shop";
      const key =
        sale.shopId && map.has(sale.shopId)
          ? sale.shopId
          : `${name.trim().toLowerCase()}__${(sale.phone || "").trim()}`;

      if (!map.has(key)) {
        map.set(key, {
          key,
          shopId: sale.shopId || "",
          shopName: name,
          proprietorName: "",
          phone: sale.phone || "N/A",
          area: sale.area || "",
          orderCount: 0,
          totalBill: 0,
          totalPaid: 0,
          totalDue: 0,
          dueOrders: [],
        });
      }
      const entry = map.get(key);
      entry.orderCount += 1;
      entry.totalBill += Number(sale.totalBill || 0);
      entry.totalPaid += Number(sale.paidAmount || 0);
      entry.totalDue += Number(sale.dueAmount || 0);
      if (sale.dueAmount > 0) {
        entry.dueOrders.push(sale);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.totalDue - a.totalDue);
  }, [shops, sales]);

  const selectedShopPreviousDue = useMemo(() => {
    if (!selectedShopId) return 0;
    const found = shopSummaries.find((s) => s.shopId === selectedShopId);
    return found ? found.totalDue : 0;
  }, [shopSummaries, selectedShopId]);

  const enrichedItems = useMemo(() => {
    return orderItems.map((row) => {
      const prod = products.find((p) => p.id === row.productId);
      return {
        ...row,
        name: prod?.name || "",
        readyStock: prod?.readyStock ?? 0,
        unit: prod?.unit || "pcs",
        subtotal: Number(row.qty || 0) * Number(row.price || 0),
      };
    });
  }, [orderItems, products]);

  const subtotalBill = enrichedItems.reduce((sum, item) => sum + item.subtotal, 0);
  const effectiveDiscount = Math.min(
    subtotalBill,
    Math.max(0, Number(discountInput || 0))
  );
  const todaysBill = Math.max(0, subtotalBill - effectiveDiscount);
  const grandTotalPayable = selectedShopPreviousDue + todaysBill;
  const parsedPaid =
    paidAmountInput === ""
      ? todaysBill
      : Math.max(0, Number(paidAmountInput || 0));
  const effectivePaid = Math.min(todaysBill, parsedPaid);
  const orderDueAmount = Math.max(0, todaysBill - effectivePaid);
  const remainingTotalDue = selectedShopPreviousDue + orderDueAmount;

  const handleSaveNewShop = () => {
    if (!newShopName.trim()) {
      setFormError("Please enter a shop name.");
      return;
    }
    const created = addShop({
      shopName: newShopName,
      proprietorName: newProprietor,
      phone: newShopPhone,
      area: newShopArea,
    });
    setSelectedShopId(created.id);
    setNewShopName("");
    setNewProprietor("");
    setNewShopPhone("");
    setNewShopArea("");
    setShowNewShopForm(false);
    setFormError("");
    showToast(`Added shop: ${created.shopName}`);
  };

  const handleProductSelect = (index, newProductId) => {
    const prod = products.find((p) => p.id === newProductId);
    setOrderItems((prev) =>
      prev.map((row, idx) =>
        idx === index
          ? {
              ...row,
              productId: newProductId,
              price: getWholesaleRate(prod),
            }
          : row
      )
    );
    setFormError("");
  };

  const handleItemChange = (index, field, value) => {
    setOrderItems((prev) =>
      prev.map((row, idx) =>
        idx === index ? { ...row, [field]: value } : row
      )
    );
    setFormError("");
  };

  const handleAddRow = () => {
    const fallbackProd = products[0];
    setOrderItems((prev) => [
      ...prev,
      {
        productId: fallbackProd?.id || "",
        qty: 1,
        price: getWholesaleRate(fallbackProd),
      },
    ]);
  };

  const handleRemoveRow = (index) => {
    if (orderItems.length <= 1) return;
    setOrderItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmitOrder = (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (!selectedShop) {
      setFormError("Please select or add a wholesale shop.");
      return;
    }

    const qtyByProduct = {};
    for (const item of enrichedItems) {
      const q = Number(item.qty || 0);
      if (!item.productId || q <= 0) {
        setFormError("Each item row must have a valid product and quantity > 0.");
        return;
      }
      qtyByProduct[item.productId] = (qtyByProduct[item.productId] || 0) + q;
    }

    for (const [pid, totalQty] of Object.entries(qtyByProduct)) {
      const prod = products.find((p) => p.id === pid);
      if (!prod || totalQty > prod.readyStock) {
        setFormError(
          `Insufficient ready stock for ${prod?.name || "selected item"} (Available: ${prod?.readyStock ?? 0}, Requested: ${totalQty}).`
        );
        return;
      }
    }

    const res = addSaleOrder({
      shopId: selectedShop.id,
      shopName: selectedShop.shopName,
      phone: selectedShop.phone,
      area: selectedShop.area,
      items: enrichedItems.map((i) => ({
        productId: i.productId,
        name: i.name,
        qty: Number(i.qty),
        price: Number(i.price),
      })),
      discount: effectiveDiscount,
      paidAmount: effectivePaid,
      date: getRelativeDate(0),
    });

    if (!res.ok) {
      setFormError(res.error || "Could not record delivery.");
      return;
    }

    setFormSuccess(
      `Delivery ${res.sale.id} saved (${formatBDT(res.sale.totalBill)}). Stock updated.`
    );
    showToast(`Delivery ${res.sale.id} saved (${formatBDT(res.sale.totalBill)}).`);
    const firstProd = products[0];
    setOrderItems([
      {
        productId: firstProd?.id || "",
        qty: 1,
        price: getWholesaleRate(firstProd),
      },
    ]);
    setDiscountInput("");
    setPaidAmountInput("");
  };

  const filteredSales = useMemo(() => {
    return sales.filter((sale) => {
      if (statusFilter === "Due Only" && sale.dueAmount <= 0) return false;
      if (statusFilter === "Paid" && sale.dueAmount > 0) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const sName = (sale.shopName || sale.customerName || "").toLowerCase();
        const sArea = (sale.area || "").toLowerCase();
        const sPhone = (sale.phone || "").toLowerCase();
        const sId = sale.id.toLowerCase();
        return (
          sName.includes(q) ||
          sArea.includes(q) ||
          sPhone.includes(q) ||
          sId.includes(q)
        );
      }
      return true;
    });
  }, [sales, statusFilter, searchQuery]);

  const filteredShops = useMemo(() => {
    return shopSummaries.filter((c) => {
      if (statusFilter === "Due Only" && c.totalDue <= 0) return false;
      if (statusFilter === "Paid" && c.totalDue > 0) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          c.shopName.toLowerCase().includes(q) ||
          (c.area || "").toLowerCase().includes(q) ||
          (c.phone || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [shopSummaries, statusFilter, searchQuery]);

  const totalLedgerDue = sales.reduce((sum, s) => sum + s.dueAmount, 0);
  const dueAccountsCount = shopSummaries.filter((s) => s.totalDue > 0).length;

  const openCollectModal = (sale) => {
    setDueModalSale(sale);
    setCollectInput(String(sale.dueAmount));
    setCollectError("");
  };

  const handleCollectSubmit = (e) => {
    e.preventDefault();
    if (!dueModalSale) return;
    const amt = Number(collectInput || 0);
    if (amt <= 0 || amt > dueModalSale.dueAmount) {
      setCollectError(
        `Enter an amount between ৳1 and ${formatBDT(dueModalSale.dueAmount)}.`
      );
      return;
    }
    collectSaleDue(dueModalSale.id, amt);
    showToast(
      `Collected ${formatBDT(amt)} from ${dueModalSale.shopName || dueModalSale.customerName}.`
    );
    setDueModalSale(null);
  };

  // Helper to get shop's previous due for a memo
  const getMemoPreviousDue = (sale) => {
    if (!sale) return 0;
    const shopTotalDue = shopSummaries.find(
      (s) =>
        (sale.shopId && s.shopId === sale.shopId) ||
        s.shopName === (sale.shopName || sale.customerName)
    )?.totalDue;
    if (shopTotalDue === undefined) return 0;
    return Math.max(0, shopTotalDue - Number(sale.dueAmount || 0));
  };

  return (
    <div className="space-y-6">
      <div className={memoSale ? "space-y-6 print:hidden" : "space-y-6"}>
        {/* Top Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl border border-stone-200 p-4">
            <p className="text-xs font-medium text-stone-500">
              {t("totalOrders")}
            </p>
            <p className="text-xl font-bold text-stone-900 mt-1 tabular-nums">
              {sales.length}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200 p-4">
            <p className="text-xs font-medium text-stone-500">
              {t("pendingBakiAccounts")}
            </p>
            <p className="text-xl font-bold text-rose-700 mt-1 tabular-nums">
              {dueAccountsCount}
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 bg-rose-50/70 rounded-2xl border border-rose-200 p-4">
            <p className="text-xs font-semibold text-rose-800">
              {t("totalOutstandingDue")}
            </p>
            <p className="text-xl font-bold text-rose-700 mt-1 tabular-nums">
              {formatBDT(totalLedgerDue)}
            </p>
          </div>
        </div>

        {/* Main Split: Wholesale Delivery Entry Form + Shop/Delivery Ledger */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Wholesale Delivery Entry Form */}
          <section className="xl:col-span-5 bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden print:hidden">
            <div className="px-5 py-4 border-b border-stone-100 bg-amber-50/50 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-amber-700" />
              <h2 className="text-sm font-bold text-stone-900">
                {t("newPosOrder")}
              </h2>
            </div>

            <form onSubmit={handleSubmitOrder} className="p-5 space-y-4">
              {/* Shop Selector + New Shop Toggle */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-stone-700">
                    {t("selectWholesaleShop")}
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowNewShopForm((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-900"
                  >
                    <Store className="w-3.5 h-3.5" />
                    {showNewShopForm ? t("cancel") : t("newShopBtn")}
                  </button>
                </div>

                {!showNewShopForm ? (
                  <>
                    <select
                      value={selectedShopId}
                      onChange={(e) => {
                        setSelectedShopId(e.target.value);
                        setFormError("");
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-sm font-medium text-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    >
                      <option value="">{t("chooseShopPlaceholder")}</option>
                      {shopSummaries
                        .filter((s) => s.shopId)
                        .map((s) => (
                          <option key={s.shopId} value={s.shopId}>
                            {s.shopName}
                            {s.area ? ` (${s.area})` : ""}
                            {s.totalDue > 0
                              ? ` — ${t("due")}: ${formatBDT(s.totalDue)}`
                              : ""}
                          </option>
                        ))}
                    </select>

                    {selectedShop && (
                      <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between text-xs">
                        <div className="text-stone-600">
                          <span className="font-semibold text-stone-900">
                            {selectedShop.area || "Dhaka"}
                          </span>{" "}
                          · {selectedShop.phone}
                        </div>
                        <span
                          className={`font-bold tabular-nums ${
                            selectedShopPreviousDue > 0
                              ? "text-rose-700"
                              : "text-emerald-700"
                          }`}
                        >
                          {t("previousDue")}: {formatBDT(selectedShopPreviousDue)}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="p-3.5 rounded-xl bg-amber-50/50 border border-amber-200 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={newShopName}
                        onChange={(e) => setNewShopName(e.target.value)}
                        placeholder={t("shopNameLabel")}
                        className="w-full px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs sm:text-sm"
                      />
                      <input
                        type="text"
                        value={newProprietor}
                        onChange={(e) => setNewProprietor(e.target.value)}
                        placeholder={t("proprietorNameLabel")}
                        className="w-full px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs sm:text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={newShopPhone}
                        onChange={(e) => setNewShopPhone(e.target.value)}
                        placeholder={t("phoneNumber")}
                        className="w-full px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs sm:text-sm"
                      />
                      <input
                        type="text"
                        value={newShopArea}
                        onChange={(e) => setNewShopArea(e.target.value)}
                        placeholder={t("areaLabel")}
                        className="w-full px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs sm:text-sm"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleSaveNewShop}
                      className="w-full py-1.5 px-3 rounded-lg bg-[#2A1A10] text-white text-xs font-bold hover:bg-stone-800"
                    >
                      {t("saveShopBtn")}
                    </button>
                  </div>
                )}
              </div>

              {/* Wholesale Line Items */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-stone-700">
                    {t("orderItems")}
                  </label>
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-900"
                  >
                    <Plus className="w-3.5 h-3.5" /> {t("addItem")}
                  </button>
                </div>

                <div className="space-y-2.5">
                  {enrichedItems.map((row, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <select
                          value={row.productId}
                          onChange={(e) =>
                            handleProductSelect(idx, e.target.value)
                          }
                          className="flex-1 px-2.5 py-2 rounded-lg border border-stone-300 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.readyStock} {p.unit})
                            </option>
                          ))}
                        </select>
                        {orderItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(idx)}
                            className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2 items-end">
                        <div>
                          <label className="block text-[11px] text-stone-500 mb-0.5">
                            {t("qtyMax")} {row.readyStock})
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={row.qty}
                            onChange={(e) =>
                              handleItemChange(idx, "qty", e.target.value)
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-sm tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-stone-500 mb-0.5">
                            {t("priceLabel")}
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={row.price}
                            onChange={(e) =>
                              handleItemChange(idx, "price", e.target.value)
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-sm tabular-nums"
                          />
                        </div>
                        <div className="text-right pb-1">
                          <span className="block text-[11px] text-stone-500">
                            {t("subtotal")}
                          </span>
                          <span className="text-sm font-bold text-stone-900 tabular-nums">
                            {formatBDT(row.subtotal)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Wholesale Bill Summary Box */}
              <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-2.5">
                <div className="flex items-center justify-between text-xs text-stone-600">
                  <span>{t("previousDue")}</span>
                  <span className="font-bold text-rose-700 tabular-nums">
                    {formatBDT(selectedShopPreviousDue)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-stone-600">
                  <span>{t("subtotal")}</span>
                  <span className="font-semibold text-stone-800 tabular-nums">
                    {formatBDT(subtotalBill)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <label className="text-xs font-semibold text-stone-700 shrink-0">
                    {t("discountLabel")}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={subtotalBill}
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                    placeholder="0"
                    className="w-28 px-2.5 py-1 rounded-lg border border-stone-300 bg-white text-right text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="flex items-center justify-between text-sm pt-2 border-t border-amber-200/80">
                  <span className="font-semibold text-stone-700">
                    {t("todaysBill")}
                  </span>
                  <span className="font-bold text-stone-900 tabular-nums">
                    {formatBDT(todaysBill)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-stone-900">
                    {t("grandTotalPayable")}
                  </span>
                  <span className="text-base font-bold text-stone-900 tabular-nums">
                    {formatBDT(grandTotalPayable)}
                  </span>
                </div>

                <div className="pt-1">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-stone-700">
                      {t("cashBkashPaidToday")}
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPaidAmountInput(String(todaysBill))}
                        className="text-[11px] font-semibold text-emerald-700 hover:underline"
                      >
                        {t("fullPaid")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaidAmountInput("0")}
                        className="text-[11px] font-semibold text-rose-700 hover:underline"
                      >
                        {t("fullBaki")}
                      </button>
                    </div>
                  </div>
                  <input
                    type="number"
                    min="0"
                    max={todaysBill}
                    value={paidAmountInput}
                    onChange={(e) => setPaidAmountInput(e.target.value)}
                    placeholder={`${todaysBill}`}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-amber-200/80 text-sm">
                  <span className="font-semibold text-rose-800">
                    {t("remainingDue")}
                  </span>
                  <span className="text-base font-bold text-rose-700 tabular-nums">
                    {formatBDT(remainingTotalDue)}
                  </span>
                </div>
              </div>

              {formError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              {formSuccess && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold shadow-xs transition-colors"
              >
                {t("submitOrder")}
              </button>
            </form>
          </section>

          {/* Filterable Delivery & Shop-Wise Due Ledger */}
          <section className="xl:col-span-7 bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex p-1 rounded-xl bg-stone-100 print:hidden">
                  <button
                    type="button"
                    onClick={() => setLedgerView("orders")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      ledgerView === "orders"
                        ? "bg-white text-stone-900 shadow-xs"
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    {t("orderLedger")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLedgerView("shops")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      ledgerView === "shops"
                        ? "bg-white text-stone-900 shadow-xs"
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    {t("shopWiseDue")} ({dueAccountsCount})
                  </button>
                </div>
                <div className="flex items-center gap-1.5 print:hidden">
                  {[
                    { key: "All", label: t("all") },
                    { key: "Due Only", label: t("dueOnly") },
                    { key: "Paid", label: t("paid") },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        statusFilter === tab.key
                          ? "bg-[#2A1A10] text-white"
                          : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative print:hidden">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("searchOrdersPlaceholder")}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            {ledgerView === "shops" ? (
              filteredShops.length === 0 ? (
                <div className="p-10 text-center text-stone-500 text-sm">
                  {t("noMatchingCustomers")}
                </div>
              ) : (
                <div className="divide-y divide-stone-100">
                  {filteredShops.map((shop) => (
                    <div
                      key={shop.key}
                      className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-amber-50/30"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-stone-900">
                            {shop.shopName}
                          </p>
                          {shop.area && (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-100 text-amber-900">
                              {shop.area}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-stone-500 mt-0.5">
                          {shop.phone} · {shop.orderCount} ·{" "}
                          {t("totalBillCol")}{" "}
                          <strong className="text-stone-800">
                            {formatBDT(shop.totalBill)}
                          </strong>{" "}
                          · {t("paidCol")}{" "}
                          <strong className="text-emerald-700">
                            {formatBDT(shop.totalPaid)}
                          </strong>
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <div className="text-left sm:text-right">
                          <p className="text-[11px] text-stone-500">
                            {t("dueBakiCol")}
                          </p>
                          <p
                            className={`text-base font-bold tabular-nums ${
                              shop.totalDue > 0
                                ? "text-rose-700"
                                : "text-emerald-700"
                            }`}
                          >
                            {shop.totalDue > 0
                              ? formatBDT(shop.totalDue)
                              : t("settled")}
                          </p>
                        </div>
                        {shop.dueOrders.length > 0 && (
                          <button
                            type="button"
                            onClick={() => openCollectModal(shop.dueOrders[0])}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold print:hidden"
                          >
                            <Banknote className="w-3.5 h-3.5" />
                            {t("collectDue")}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : filteredSales.length === 0 ? (
              <div className="p-10 text-center text-stone-500 text-sm">
                {t("noMatchingOrders")}
              </div>
            ) : (
              <>
                {/* Mobile Cards */}
                <div className="divide-y divide-stone-100 md:hidden">
                  {filteredSales.map((sale) => (
                    <div key={sale.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-stone-900">
                            {sale.shopName || sale.customerName}
                          </p>
                          <p className="text-xs text-stone-500">
                            {sale.id} · {sale.date}
                            {sale.area ? ` · ${sale.area}` : ""} · {sale.phone}
                          </p>
                        </div>
                        {sale.dueAmount === 0 ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                            {t("paid")}
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-800">
                            {t("due")}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-stone-600 bg-stone-50 p-2 rounded-lg">
                        {sale.items
                          .map(
                            (i) => `${i.name} (${i.qty} × ${formatBDT(i.price)})`
                          )
                          .join(", ")}
                      </p>

                      <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                        <div>
                          <span className="text-stone-500 block">
                            {t("totalBillCol")}
                          </span>
                          <span className="font-bold text-stone-900 tabular-nums">
                            {formatBDT(sale.totalBill)}
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-500 block">
                            {t("paidCol")}
                          </span>
                          <span className="font-semibold text-emerald-700 tabular-nums">
                            {formatBDT(sale.paidAmount)}
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-500 block">
                            {t("dueBakiCol")}
                          </span>
                          <span className="font-bold text-rose-700 tabular-nums">
                            {formatBDT(sale.dueAmount)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1 print:hidden">
                        {sale.dueAmount > 0 && (
                          <button
                            type="button"
                            onClick={() => openCollectModal(sale)}
                            className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                          >
                            <Banknote className="w-3.5 h-3.5" /> {t("collectDue")}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setMemoSale(sale)}
                          className="py-2 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold flex items-center justify-center gap-1.5"
                        >
                          <Printer className="w-3.5 h-3.5" /> {t("memo")}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-stone-50/80 border-b border-stone-200/80 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                        <th className="py-3 px-4">{t("orderCol")}</th>
                        <th className="py-3 px-4">{t("customerCol")}</th>
                        <th className="py-3 px-4">{t("itemsCol")}</th>
                        <th className="py-3 px-3 text-right">
                          {t("totalBillCol")}
                        </th>
                        <th className="py-3 px-3 text-right">
                          {t("paidCol")}
                        </th>
                        <th className="py-3 px-3 text-right">
                          {t("dueBakiCol")}
                        </th>
                        <th className="py-3 px-4 text-right print:hidden">
                          {t("actions")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 text-sm">
                      {filteredSales.map((sale) => (
                        <tr key={sale.id} className="hover:bg-amber-50/30">
                          <td className="py-3 px-4 whitespace-nowrap">
                            <p className="font-semibold text-stone-900">
                              {sale.id}
                            </p>
                            <p className="text-xs text-stone-500">{sale.date}</p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-medium text-stone-900">
                              {sale.shopName || sale.customerName}
                            </p>
                            <p className="text-xs text-stone-500">
                              {sale.area ? `${sale.area} · ` : ""}
                              {sale.phone}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-xs text-stone-600 max-w-[200px]">
                            {sale.items
                              .map((i) => `${i.name} ×${i.qty}`)
                              .join(", ")}
                          </td>
                          <td className="py-3 px-3 text-right font-semibold tabular-nums">
                            {formatBDT(sale.totalBill)}
                          </td>
                          <td className="py-3 px-3 text-right text-emerald-700 font-medium tabular-nums">
                            {formatBDT(sale.paidAmount)}
                          </td>
                          <td className="py-3 px-3 text-right font-bold tabular-nums">
                            {sale.dueAmount > 0 ? (
                              <span className="text-rose-700">
                                {formatBDT(sale.dueAmount)}
                              </span>
                            ) : (
                              <span className="text-emerald-700 text-xs font-semibold">
                                {t("paid")}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right print:hidden">
                            <div className="inline-flex items-center gap-1.5">
                              {sale.dueAmount > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => openCollectModal(sale)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                                >
                                  <Banknote className="w-3.5 h-3.5" />
                                  {t("collectDue")}
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                                  {t("settled")}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => setMemoSale(sale)}
                                title={t("customerCashMemo")}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold transition-colors"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                {t("memo")}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </div>

        {/* Collect Due Modal */}
        <Modal
          isOpen={Boolean(dueModalSale)}
          onClose={() => setDueModalSale(null)}
          title={t("collectDueTitle")}
          subtitle={
            dueModalSale
              ? `${dueModalSale.id} · ${dueModalSale.shopName || dueModalSale.customerName}`
              : ""
          }
          maxWidth="max-w-md"
        >
          {dueModalSale && (
            <form onSubmit={handleCollectSubmit} className="space-y-4">
              <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-stone-50 border border-stone-200 text-center">
                <div>
                  <p className="text-[11px] text-stone-500">
                    {t("totalBillCol")}
                  </p>
                  <p className="text-sm font-bold text-stone-900 tabular-nums">
                    {formatBDT(dueModalSale.totalBill)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-stone-500">{t("paidCol")}</p>
                  <p className="text-sm font-bold text-emerald-700 tabular-nums">
                    {formatBDT(dueModalSale.paidAmount)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-stone-500">
                    {t("currentDue")}
                  </p>
                  <p className="text-sm font-bold text-rose-700 tabular-nums">
                    {formatBDT(dueModalSale.dueAmount)}
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-stone-700">
                    {t("amountReceivedToday")}
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setCollectInput(String(dueModalSale.dueAmount))
                    }
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    {t("payFullDue")}
                  </button>
                </div>
                <input
                  type="number"
                  min="1"
                  max={dueModalSale.dueAmount}
                  value={collectInput}
                  onChange={(e) => {
                    setCollectInput(e.target.value);
                    setCollectError("");
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {collectError && (
                <p className="text-xs text-rose-700 font-medium">
                  {collectError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDueModalSale(null)}
                  className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-300 text-stone-700 hover:bg-stone-50"
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  {t("recordPayment")}
                </button>
              </div>
            </form>
          )}
        </Modal>
      </div>

      {/* Wholesale Delivery Memo / Challan Modal */}
      <Modal
        isOpen={Boolean(memoSale)}
        onClose={() => setMemoSale(null)}
        title={t("customerCashMemo")}
        subtitle={memoSale ? `${memoSale.id} · ${memoSale.date}` : ""}
        maxWidth="max-w-md"
      >
        {memoSale && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 space-y-3 text-sm">
              <div className="text-center border-b border-dashed border-stone-300 pb-3">
                <h3 className="text-base font-bold text-stone-900">
                  {shopProfile.name}
                </h3>
                <p className="text-[11px] text-stone-500">
                  {shopProfile.tagline} · {shopProfile.address}
                </p>
                <p className="text-[11px] font-semibold text-amber-800 mt-0.5">
                  {t("wholesaleChallanTitle")}
                </p>
              </div>

              <div className="flex justify-between text-xs text-stone-600">
                <div>
                  <p>
                    <strong className="text-stone-900">
                      {memoSale.shopName || memoSale.customerName}
                    </strong>
                  </p>
                  {memoSale.area && <p>{memoSale.area}</p>}
                  <p>{memoSale.phone}</p>
                </div>
                <div className="text-right">
                  <p>
                    <strong className="text-stone-900">{memoSale.id}</strong>
                  </p>
                  <p>{memoSale.date}</p>
                </div>
              </div>

              <table className="w-full text-xs border-t border-b border-dashed border-stone-300">
                <thead>
                  <tr className="text-stone-500 border-b border-stone-200">
                    <th className="py-1.5 text-left">{t("itemCol")}</th>
                    <th className="py-1.5 text-right">{t("qtyCol")}</th>
                    <th className="py-1.5 text-right">{t("rateCol")}</th>
                    <th className="py-1.5 text-right">{t("total")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {memoSale.items.map((item, i) => (
                    <tr key={i}>
                      <td className="py-1.5 font-medium text-stone-800">
                        {item.name}
                      </td>
                      <td className="py-1.5 text-right tabular-nums">
                        {item.qty}
                      </td>
                      <td className="py-1.5 text-right tabular-nums">
                        {formatBDT(item.price)}
                      </td>
                      <td className="py-1.5 text-right font-semibold tabular-nums">
                        {formatBDT(item.qty * item.price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-stone-600">
                  <span>{t("previousDue")}</span>
                  <span className="tabular-nums">
                    {formatBDT(getMemoPreviousDue(memoSale))}
                  </span>
                </div>
                {memoSale.discount > 0 && (
                  <div className="flex justify-between text-amber-800">
                    <span>{t("discountLabel")}</span>
                    <span className="tabular-nums">
                      -{formatBDT(memoSale.discount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-stone-600">{t("todaysBill")}</span>
                  <span className="font-bold text-stone-900 tabular-nums">
                    {formatBDT(memoSale.totalBill)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">{t("paidCol")}</span>
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    {formatBDT(memoSale.paidAmount)}
                  </span>
                </div>
                <div className="flex justify-between pt-1 border-t border-stone-200">
                  <span className="font-bold text-rose-800">
                    {t("remainingDue")}
                  </span>
                  <span className="font-bold text-rose-700 tabular-nums">
                    {formatBDT(
                      getMemoPreviousDue(memoSale) + memoSale.dueAmount
                    )}
                  </span>
                </div>
              </div>

              {Array.isArray(memoSale.paymentHistory) &&
                memoSale.paymentHistory.length > 0 && (
                  <div className="pt-2 border-t border-dashed border-stone-300 space-y-1">
                    <p className="text-[11px] font-semibold text-stone-500">
                      {t("paymentHistory")}
                    </p>
                    {memoSale.paymentHistory.map((p) => (
                      <div
                        key={p.id}
                        className="flex justify-between text-[11px] text-stone-600"
                      >
                        <span>
                          {p.date} · {p.note}
                        </span>
                        <span className="font-semibold text-emerald-700 tabular-nums">
                          {formatBDT(p.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setMemoSale(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-300 text-stone-700 hover:bg-stone-50"
              >
                {t("close")}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold bg-[#2A1A10] text-white hover:bg-stone-800"
              >
                <Printer className="w-4 h-4" /> {t("printMemo")}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Print-only Clean Wholesale Challan Sheet */}
      {memoSale && (
        <div className="hidden print:block max-w-sm mx-auto p-4 border border-stone-400 text-stone-900">
          <div className="text-center border-b border-dashed border-stone-400 pb-2 mb-3">
            <h2 className="text-lg font-bold">{shopProfile.name}</h2>
            <p className="text-xs">{shopProfile.tagline}</p>
            <p className="text-[11px] text-stone-600">
              {shopProfile.address} · Tel: {shopProfile.phone}
            </p>
            <p className="text-[11px] font-bold mt-0.5">
              {t("wholesaleChallanTitle")} · {memoSale.id}
            </p>
          </div>
          <div className="text-xs space-y-0.5 mb-3">
            <p>
              <strong>{memoSale.shopName || memoSale.customerName}</strong>
              {memoSale.area ? ` (${memoSale.area})` : ""}
            </p>
            <p>{memoSale.phone}</p>
            <p>{memoSale.date}</p>
          </div>
          <table className="w-full text-xs border-t border-b border-dashed border-stone-400 mb-3">
            <thead>
              <tr className="border-b border-stone-300">
                <th className="py-1 text-left">{t("itemCol")}</th>
                <th className="py-1 text-right">{t("qtyCol")}</th>
                <th className="py-1 text-right">{t("rateCol")}</th>
                <th className="py-1 text-right">{t("total")}</th>
              </tr>
            </thead>
            <tbody>
              {memoSale.items.map((item, i) => (
                <tr key={i}>
                  <td className="py-1">{item.name}</td>
                  <td className="py-1 text-right">{item.qty}</td>
                  <td className="py-1 text-right">{formatBDT(item.price)}</td>
                  <td className="py-1 text-right">
                    {formatBDT(item.qty * item.price)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="text-xs space-y-1">
            <div className="flex justify-between">
              <span>{t("previousDue")}:</span>
              <span>{formatBDT(getMemoPreviousDue(memoSale))}</span>
            </div>
            <div className="flex justify-between">
              <span>{t("todaysBill")}:</span>
              <strong>{formatBDT(memoSale.totalBill)}</strong>
            </div>
            <div className="flex justify-between">
              <span>{t("paidCol")}:</span>
              <span>{formatBDT(memoSale.paidAmount)}</span>
            </div>
            <div className="flex justify-between border-t border-stone-300 pt-1 font-bold">
              <span>{t("remainingDue")}:</span>
              <span>
                {formatBDT(getMemoPreviousDue(memoSale) + memoSale.dueAmount)}
              </span>
            </div>
          </div>
          <p className="text-center text-[11px] mt-4 pt-2 border-t border-dashed border-stone-400">
            {t("thankYouBusiness")}
          </p>
        </div>
      )}
    </div>
  );
}
