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
} from "lucide-react";
import { useBakeryStore, formatBDT } from "@/store/useBakeryStore";
import { getRelativeDate } from "@/data/bakeryMockData";
import Modal from "@/components/Modal";

export default function SalesPage() {
  const products = useBakeryStore((s) => s.products);
  const sales = useBakeryStore((s) => s.sales);
  const addSaleOrder = useBakeryStore((s) => s.addSaleOrder);
  const collectSaleDue = useBakeryStore((s) => s.collectSaleDue);
  const showToast = useBakeryStore((s) => s.showToast);
  const shopProfile = useBakeryStore((s) => s.shopProfile) || {
    name: "Sonar Bangla Bakery",
    tagline: "Fresh Bread, Cakes & Confectionery",
    address: "Dhaka, Bangladesh",
    phone: "01700-000000",
  };

  // POS Billing Form State
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [customerType, setCustomerType] = useState("Retail");
  const [orderItems, setOrderItems] = useState([
    { productId: "prod-1", qty: 1, price: 60 },
  ]);
  const [discountInput, setDiscountInput] = useState("");
  const [paidAmountInput, setPaidAmountInput] = useState("");
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  // Ledger Filter & Search
  const [ledgerView, setLedgerView] = useState("orders"); // "orders" | "customers"
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  // Collect Due Modal State
  const [dueModalSale, setDueModalSale] = useState(null);
  const [collectInput, setCollectInput] = useState("");
  const [collectError, setCollectError] = useState("");

  // Cash Memo / Receipt Modal State
  const [memoSale, setMemoSale] = useState(null);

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

  const getProductRate = (prod, type) => {
    if (!prod) return 0;
    return type === "Wholesale"
      ? (prod.wholesalePrice ?? prod.price ?? 0)
      : (prod.price ?? 0);
  };

  const handleCustomerTypeChange = (newType) => {
    setCustomerType(newType);
    setOrderItems((prev) =>
      prev.map((row) => {
        const prod = products.find((p) => p.id === row.productId);
        return { ...row, price: getProductRate(prod, newType) };
      })
    );
  };

  const subtotalBill = enrichedItems.reduce((sum, item) => sum + item.subtotal, 0);
  const effectiveDiscount = Math.min(
    subtotalBill,
    Math.max(0, Number(discountInput || 0))
  );
  const totalBill = Math.max(0, subtotalBill - effectiveDiscount);
  const parsedPaid =
    paidAmountInput === "" ? totalBill : Math.max(0, Number(paidAmountInput || 0));
  const effectivePaid = Math.min(totalBill, parsedPaid);
  const dueAmount = Math.max(0, totalBill - effectivePaid);

  const handleProductSelect = (index, newProductId) => {
    const prod = products.find((p) => p.id === newProductId);
    setOrderItems((prev) =>
      prev.map((row, idx) =>
        idx === index
          ? {
              ...row,
              productId: newProductId,
              price: getProductRate(prod, customerType),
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
        price: getProductRate(fallbackProd, customerType),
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

    if (!customerName.trim()) {
      setFormError("Please enter a customer or shop name.");
      return;
    }

    // Validate combined quantities per product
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
      customerName,
      phone,
      customerType,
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
      setFormError(res.error || "Could not record order.");
      return;
    }

    setFormSuccess(
      `Order ${res.sale.id} saved (${formatBDT(res.sale.totalBill)}). Stock updated automatically.`
    );
    showToast(`Order ${res.sale.id} saved (${formatBDT(res.sale.totalBill)}).`);
    setCustomerName("");
    setPhone("");
    setCustomerType("Retail");
    const firstProd = products[0];
    setOrderItems([
      {
        productId: firstProd?.id || "",
        qty: 1,
        price: getProductRate(firstProd, "Retail"),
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
        const matchesName = sale.customerName.toLowerCase().includes(q);
        const matchesPhone = sale.phone.toLowerCase().includes(q);
        const matchesId = sale.id.toLowerCase().includes(q);
        return matchesName || matchesPhone || matchesId;
      }
      return true;
    });
  }, [sales, statusFilter, searchQuery]);

  const totalLedgerDue = sales.reduce((sum, s) => sum + s.dueAmount, 0);
  const dueAccountsCount = sales.filter((s) => s.dueAmount > 0).length;

  const customerSummaries = useMemo(() => {
    const map = new Map();
    for (const sale of sales) {
      const key = `${sale.customerName.trim().toLowerCase()}__${(sale.phone || "").trim()}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          customerName: sale.customerName,
          phone: sale.phone,
          customerType: sale.customerType,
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
  }, [sales]);

  const filteredCustomers = useMemo(() => {
    return customerSummaries.filter((c) => {
      if (statusFilter === "Due Only" && c.totalDue <= 0) return false;
      if (statusFilter === "Paid" && c.totalDue > 0) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          c.customerName.toLowerCase().includes(q) ||
          (c.phone || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [customerSummaries, statusFilter, searchQuery]);

  const handleQuickSelectCustomer = (key) => {
    if (!key) return;
    const found = customerSummaries.find((c) => c.key === key);
    if (!found) return;
    setCustomerName(found.customerName);
    setPhone(found.phone === "N/A" ? "" : found.phone);
    handleCustomerTypeChange(found.customerType || "Retail");
  };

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
    showToast(`Collected ${formatBDT(amt)} from ${dueModalSale.customerName}.`);
    setDueModalSale(null);
  };

  return (
    <div className="space-y-6">
      <div className={memoSale ? "space-y-6 print:hidden" : "space-y-6"}>
      {/* Top Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <p className="text-xs font-medium text-stone-500">Total Orders</p>
          <p className="text-xl font-bold text-stone-900 mt-1 tabular-nums">
            {sales.length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <p className="text-xs font-medium text-stone-500">
            Pending Baki Accounts
          </p>
          <p className="text-xl font-bold text-rose-700 mt-1 tabular-nums">
            {dueAccountsCount}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 bg-rose-50/70 rounded-2xl border border-rose-200 p-4">
          <p className="text-xs font-semibold text-rose-800">
            Total Outstanding Due / Baki
          </p>
          <p className="text-xl font-bold text-rose-700 mt-1 tabular-nums">
            {formatBDT(totalLedgerDue)}
          </p>
        </div>
      </div>

      {/* Main Split: POS Billing Form + Filterable Order Ledger */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Multi-Item POS Billing Form */}
        <section className="xl:col-span-5 bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden print:hidden">
          <div className="px-5 py-4 border-b border-stone-100 bg-amber-50/50 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-amber-700" />
            <h2 className="text-sm font-bold text-stone-900">
              New POS Order & Baki Billing
            </h2>
          </div>

          <form onSubmit={handleSubmitOrder} className="p-5 space-y-4">
            {customerSummaries.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Quick Select Existing Customer
                </label>
                <select
                  value=""
                  onChange={(e) => handleQuickSelectCustomer(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 text-xs sm:text-sm text-stone-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">-- Select repeat customer / shop --</option>
                  {customerSummaries.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.customerName} ({c.customerType})
                      {c.totalDue > 0 ? ` — Due: ${formatBDT(c.totalDue)}` : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Customer / Shop Name *
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g., Bismillah Store / Walk-in"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XX-XXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Customer Type
              </label>
              <div className="grid grid-cols-2 gap-2">
                {["Retail", "Wholesale"].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleCustomerTypeChange(type)}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                      customerType === type
                        ? "bg-amber-600 text-white border-amber-600"
                        : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Dynamic Products List */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-stone-700">
                  Order Items
                </label>
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-900"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Item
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
                        onChange={(e) => handleProductSelect(idx, e.target.value)}
                        className="flex-1 px-2.5 py-2 rounded-lg border border-stone-300 bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (Stock: {p.readyStock} {p.unit})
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
                          Qty (Max {row.readyStock})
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
                          Price (৳)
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
                          Subtotal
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

            {/* Totals & Payment */}
            <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-3">
              <div className="flex items-center justify-between text-xs text-stone-600">
                <span>Subtotal</span>
                <span className="font-semibold text-stone-800 tabular-nums">
                  {formatBDT(subtotalBill)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <label className="text-xs font-semibold text-stone-700 shrink-0">
                  Discount (৳)
                </label>
                <input
                  type="number"
                  min="0"
                  max={subtotalBill}
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                  placeholder="0"
                  className="w-28 px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-right text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="flex items-center justify-between text-sm pt-2 border-t border-amber-200/80">
                <span className="font-semibold text-stone-700">Total Bill</span>
                <span className="text-lg font-bold text-stone-900 tabular-nums">
                  {formatBDT(totalBill)}
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-stone-700">
                    Paid Amount (৳)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPaidAmountInput(String(totalBill))}
                      className="text-[11px] font-semibold text-emerald-700 hover:underline"
                    >
                      Full Paid
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaidAmountInput("0")}
                      className="text-[11px] font-semibold text-rose-700 hover:underline"
                    >
                      Full Baki
                    </button>
                  </div>
                </div>
                <input
                  type="number"
                  min="0"
                  max={totalBill}
                  value={paidAmountInput}
                  onChange={(e) => setPaidAmountInput(e.target.value)}
                  placeholder={`Default: ${totalBill} (Full Paid)`}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-amber-200/80 text-sm">
                <span className="font-semibold text-rose-800">
                  Due Amount (Baki)
                </span>
                <span className="text-base font-bold text-rose-700 tabular-nums">
                  {formatBDT(dueAmount)}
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
              Submit Order & Deduct Stock
            </button>
          </form>
        </section>

        {/* Filterable Order & Customer Due Ledger */}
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
                  Order Ledger
                </button>
                <button
                  type="button"
                  onClick={() => setLedgerView("customers")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    ledgerView === "customers"
                      ? "bg-white text-stone-900 shadow-xs"
                      : "text-stone-600 hover:text-stone-900"
                  }`}
                >
                  Customer-wise Baki ({customerSummaries.filter((c) => c.totalDue > 0).length})
                </button>
              </div>
              <div className="flex items-center gap-1.5 print:hidden">
                {["All", "Due Only", "Paid"].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      statusFilter === tab
                        ? "bg-[#2A1A10] text-white"
                        : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                    }`}
                  >
                    {tab}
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
                placeholder="Search by customer name, phone, or order ID..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {ledgerView === "customers" ? (
            filteredCustomers.length === 0 ? (
              <div className="p-10 text-center text-stone-500 text-sm">
                No matching customers found.
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {filteredCustomers.map((cust) => (
                  <div
                    key={cust.key}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-amber-50/30"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-stone-900">
                          {cust.customerName}
                        </p>
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-stone-100 text-stone-700">
                          {cust.customerType}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-0.5">
                        {cust.phone} · {cust.orderCount} order
                        {cust.orderCount === 1 ? "" : "s"} · Billed{" "}
                        <strong className="text-stone-800">
                          {formatBDT(cust.totalBill)}
                        </strong>{" "}
                        · Paid{" "}
                        <strong className="text-emerald-700">
                          {formatBDT(cust.totalPaid)}
                        </strong>
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="text-left sm:text-right">
                        <p className="text-[11px] text-stone-500">Total Baki</p>
                        <p
                          className={`text-base font-bold tabular-nums ${
                            cust.totalDue > 0
                              ? "text-rose-700"
                              : "text-emerald-700"
                          }`}
                        >
                          {cust.totalDue > 0
                            ? formatBDT(cust.totalDue)
                            : "Settled"}
                        </p>
                      </div>
                      {cust.dueOrders.length > 0 && (
                        <button
                          type="button"
                          onClick={() => openCollectModal(cust.dueOrders[0])}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold print:hidden"
                        >
                          <Banknote className="w-3.5 h-3.5" />
                          Collect Due
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : filteredSales.length === 0 ? (
            <div className="p-10 text-center text-stone-500 text-sm">
              No matching sales orders found.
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
                          {sale.customerName}
                        </p>
                        <p className="text-xs text-stone-500">
                          {sale.id} · {sale.date} · {sale.customerType} · {sale.phone}
                        </p>
                      </div>
                      {sale.dueAmount === 0 ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                          Paid
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-800">
                          Due
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-stone-600 bg-stone-50 p-2 rounded-lg">
                      {sale.items
                        .map((i) => `${i.name} (${i.qty} × ${formatBDT(i.price)})`)
                        .join(", ")}
                    </p>

                    <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                      <div>
                        <span className="text-stone-500 block">Bill</span>
                        <span className="font-bold text-stone-900 tabular-nums">
                          {formatBDT(sale.totalBill)}
                        </span>
                      </div>
                      <div>
                        <span className="text-stone-500 block">Paid</span>
                        <span className="font-semibold text-emerald-700 tabular-nums">
                          {formatBDT(sale.paidAmount)}
                        </span>
                      </div>
                      <div>
                        <span className="text-stone-500 block">Baki Due</span>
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
                          <Banknote className="w-3.5 h-3.5" /> Collect Due
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setMemoSale(sale)}
                        className="py-2 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <Printer className="w-3.5 h-3.5" /> Memo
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
                      <th className="py-3 px-4">Order / Date</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Items</th>
                      <th className="py-3 px-3 text-right">Bill</th>
                      <th className="py-3 px-3 text-right">Paid</th>
                      <th className="py-3 px-3 text-right">Due</th>
                      <th className="py-3 px-4 text-right print:hidden">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-sm">
                    {filteredSales.map((sale) => (
                      <tr key={sale.id} className="hover:bg-amber-50/30">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <p className="font-semibold text-stone-900">{sale.id}</p>
                          <p className="text-xs text-stone-500">{sale.date}</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-stone-900">
                            {sale.customerName}
                          </p>
                          <p className="text-xs text-stone-500">
                            {sale.customerType} · {sale.phone}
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
                              Paid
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
                                Collect Due
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                                Settled
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => setMemoSale(sale)}
                              title="View & Print Cash Memo"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold transition-colors"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              Memo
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
        title="Collect Customer Due (Baki)"
        subtitle={
          dueModalSale
            ? `${dueModalSale.id} · ${dueModalSale.customerName}`
            : ""
        }
        maxWidth="max-w-md"
      >
        {dueModalSale && (
          <form onSubmit={handleCollectSubmit} className="space-y-4">
            <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-stone-50 border border-stone-200 text-center">
              <div>
                <p className="text-[11px] text-stone-500">Total Bill</p>
                <p className="text-sm font-bold text-stone-900 tabular-nums">
                  {formatBDT(dueModalSale.totalBill)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-stone-500">Paid</p>
                <p className="text-sm font-bold text-emerald-700 tabular-nums">
                  {formatBDT(dueModalSale.paidAmount)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-stone-500">Current Due</p>
                <p className="text-sm font-bold text-rose-700 tabular-nums">
                  {formatBDT(dueModalSale.dueAmount)}
                </p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-stone-700">
                  Amount Received Today (৳)
                </label>
                <button
                  type="button"
                  onClick={() => setCollectInput(String(dueModalSale.dueAmount))}
                  className="text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Pay Full Due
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
              <p className="text-xs text-rose-700 font-medium">{collectError}</p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDueModalSale(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-300 text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700"
              >
                Record Payment
              </button>
            </div>
          </form>
        )}
      </Modal>
      </div>

      {/* Customer Cash Memo / Printable Receipt Modal */}
      <Modal
        isOpen={Boolean(memoSale)}
        onClose={() => setMemoSale(null)}
        title="Customer Cash Memo"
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
                <p className="text-[11px] text-stone-500">
                  Tel: {shopProfile.phone}
                </p>
              </div>

              <div className="flex justify-between text-xs text-stone-600">
                <div>
                  <p>
                    <span className="text-stone-400">Customer:</span>{" "}
                    <strong className="text-stone-900">
                      {memoSale.customerName}
                    </strong>
                  </p>
                  <p>
                    <span className="text-stone-400">Phone:</span>{" "}
                    {memoSale.phone}
                  </p>
                </div>
                <div className="text-right">
                  <p>
                    <span className="text-stone-400">Memo:</span>{" "}
                    <strong className="text-stone-900">{memoSale.id}</strong>
                  </p>
                  <p>
                    <span className="text-stone-400">Type:</span>{" "}
                    {memoSale.customerType}
                  </p>
                </div>
              </div>

              <table className="w-full text-xs border-t border-b border-dashed border-stone-300">
                <thead>
                  <tr className="text-stone-500 border-b border-stone-200">
                    <th className="py-1.5 text-left">Item</th>
                    <th className="py-1.5 text-right">Qty</th>
                    <th className="py-1.5 text-right">Rate</th>
                    <th className="py-1.5 text-right">Total</th>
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
                {memoSale.discount > 0 && (
                  <>
                    <div className="flex justify-between text-stone-600">
                      <span>Subtotal</span>
                      <span className="tabular-nums">
                        {formatBDT(memoSale.subtotal ?? memoSale.totalBill + memoSale.discount)}
                      </span>
                    </div>
                    <div className="flex justify-between text-amber-800">
                      <span>Discount</span>
                      <span className="tabular-nums">
                        -{formatBDT(memoSale.discount)}
                      </span>
                    </div>
                  </>
                )}
                <div className="flex justify-between">
                  <span className="text-stone-600">Total Bill</span>
                  <span className="font-bold text-stone-900 tabular-nums">
                    {formatBDT(memoSale.totalBill)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-600">Paid Amount</span>
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    {formatBDT(memoSale.paidAmount)}
                  </span>
                </div>
                <div className="flex justify-between pt-1 border-t border-stone-200">
                  <span className="font-bold text-rose-800">Due / Baki</span>
                  <span className="font-bold text-rose-700 tabular-nums">
                    {formatBDT(memoSale.dueAmount)}
                  </span>
                </div>
              </div>

              {Array.isArray(memoSale.paymentHistory) &&
                memoSale.paymentHistory.length > 0 && (
                  <div className="pt-2 border-t border-dashed border-stone-300 space-y-1">
                    <p className="text-[11px] font-semibold text-stone-500">
                      Payment History:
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
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold bg-[#2A1A10] text-white hover:bg-stone-800"
              >
                <Printer className="w-4 h-4" /> Print Memo
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Print-only Clean Cash Memo Sheet */}
      {memoSale && (
        <div className="hidden print:block max-w-sm mx-auto p-4 border border-stone-400 text-stone-900">
          <div className="text-center border-b border-dashed border-stone-400 pb-2 mb-3">
            <h2 className="text-lg font-bold">{shopProfile.name}</h2>
            <p className="text-xs">{shopProfile.tagline}</p>
            <p className="text-[11px] text-stone-600">
              {shopProfile.address} · Tel: {shopProfile.phone}
            </p>
            <p className="text-[11px] text-stone-600">
              Customer Cash Memo · {memoSale.id}
            </p>
          </div>
          <div className="text-xs space-y-0.5 mb-3">
            <p>
              <strong>Customer:</strong> {memoSale.customerName} (
              {memoSale.customerType})
            </p>
            <p>
              <strong>Phone:</strong> {memoSale.phone}
            </p>
            <p>
              <strong>Date:</strong> {memoSale.date}
            </p>
          </div>
          <table className="w-full text-xs border-t border-b border-dashed border-stone-400 mb-3">
            <thead>
              <tr className="border-b border-stone-300">
                <th className="py-1 text-left">Item</th>
                <th className="py-1 text-right">Qty</th>
                <th className="py-1 text-right">Rate</th>
                <th className="py-1 text-right">Total</th>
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
              <span>Total Bill:</span>
              <strong>{formatBDT(memoSale.totalBill)}</strong>
            </div>
            <div className="flex justify-between">
              <span>Paid:</span>
              <span>{formatBDT(memoSale.paidAmount)}</span>
            </div>
            <div className="flex justify-between border-t border-stone-300 pt-1 font-bold">
              <span>Due / Baki:</span>
              <span>{formatBDT(memoSale.dueAmount)}</span>
            </div>
          </div>
          <p className="text-center text-[11px] mt-4 pt-2 border-t border-dashed border-stone-400">
            Thank you for your business!
          </p>
        </div>
      )}
    </div>
  );
}
