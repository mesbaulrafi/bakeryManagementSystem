"use client";

import { useState } from "react";
import {
  PackagePlus,
  PackageMinus,
  ChefHat,
  AlertTriangle,
  CheckCircle2,
  ArrowDownLeft,
  ArrowUpRight,
  Boxes,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";
import { useBakeryStore, formatBDT } from "@/store/useBakeryStore";
import { getRelativeDate } from "@/data/bakeryMockData";
import Modal from "@/components/Modal";

export default function StockPage() {
  const rawMaterials = useBakeryStore((s) => s.rawMaterials);
  const materialLogs = useBakeryStore((s) => s.materialLogs);
  const products = useBakeryStore((s) => s.products);
  const productionLogs = useBakeryStore((s) => s.productionLogs) || [];
  const wastageLogs = useBakeryStore((s) => s.wastageLogs) || [];
  const stockInMaterial = useBakeryStore((s) => s.stockInMaterial);
  const stockOutMaterial = useBakeryStore((s) => s.stockOutMaterial);
  const addProductProduction = useBakeryStore((s) => s.addProductProduction);
  const logProductWastage = useBakeryStore((s) => s.logProductWastage);
  const addRawMaterial = useBakeryStore((s) => s.addRawMaterial);
  const updateRawMaterial = useBakeryStore((s) => s.updateRawMaterial);
  const deleteRawMaterial = useBakeryStore((s) => s.deleteRawMaterial);
  const addProduct = useBakeryStore((s) => s.addProduct);
  const updateProduct = useBakeryStore((s) => s.updateProduct);
  const deleteProduct = useBakeryStore((s) => s.deleteProduct);
  const showToast = useBakeryStore((s) => s.showToast);

  const [activeTab, setActiveTab] = useState("materials");

  // Stock In Modal State
  const [stockInOpen, setStockInOpen] = useState(false);
  const [inMaterialId, setInMaterialId] = useState("rm-1");
  const [inQty, setInQty] = useState("");
  const [inCost, setInCost] = useState("");
  const [inDate, setInDate] = useState(getRelativeDate(0));
  const [inNote, setInNote] = useState("");
  const [inError, setInError] = useState("");

  // Stock Out Modal State
  const [stockOutOpen, setStockOutOpen] = useState(false);
  const [outMaterialId, setOutMaterialId] = useState("rm-1");
  const [outQty, setOutQty] = useState("");
  const [outDate, setOutDate] = useState(getRelativeDate(0));
  const [outNote, setOutNote] = useState("");
  const [outError, setOutError] = useState("");

  // Add Daily Production Modal State
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [prodId, setProdId] = useState("prod-1");
  const [prodQty, setProdQty] = useState("");
  const [prodDate, setProdDate] = useState(getRelativeDate(0));
  const [prodNote, setProdNote] = useState("");
  const [prodError, setProdError] = useState("");

  // Log Wastage / Damage Modal State
  const [wastageModalOpen, setWastageModalOpen] = useState(false);
  const [wasteProdId, setWasteProdId] = useState("prod-1");
  const [wasteQty, setWasteQty] = useState("");
  const [wasteDate, setWasteDate] = useState(getRelativeDate(0));
  const [wasteReason, setWasteReason] = useState("");
  const [wasteError, setWasteError] = useState("");

  // Add / Edit Raw Material Modal State
  const [matModalOpen, setMatModalOpen] = useState(false);
  const [editingMatId, setEditingMatId] = useState(null);
  const [matName, setMatName] = useState("");
  const [matUnit, setMatUnit] = useState("kg");
  const [matStock, setMatStock] = useState("0");
  const [matMinAlert, setMatMinAlert] = useState("10");
  const [matUnitPrice, setMatUnitPrice] = useState("0");
  const [matError, setMatError] = useState("");

  // Add / Edit Product Modal State
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingProdId, setEditingProdId] = useState(null);
  const [itemName, setItemName] = useState("");
  const [itemCategory, setItemCategory] = useState("Bread & Ruti");
  const [itemPrice, setItemPrice] = useState("0");
  const [itemWholesalePrice, setItemWholesalePrice] = useState("0");
  const [itemReadyStock, setItemReadyStock] = useState("0");
  const [itemUnit, setItemUnit] = useState("pcs");
  const [itemError, setItemError] = useState("");

  const lowStockCount = rawMaterials.filter(
    (m) => m.currentStock < m.minAlertLevel
  ).length;
  const totalRawValue = rawMaterials.reduce(
    (sum, m) => sum + m.currentStock * m.unitPrice,
    0
  );
  const totalReadyUnits = products.reduce((sum, p) => sum + p.readyStock, 0);

  const openStockInModal = (materialId = rawMaterials[0]?.id || "rm-1") => {
    setInMaterialId(materialId);
    setInQty("");
    setInCost("");
    setInDate(getRelativeDate(0));
    setInNote("");
    setInError("");
    setStockInOpen(true);
  };

  const handleInQtyChange = (val, matId = inMaterialId) => {
    setInQty(val);
    const mat = rawMaterials.find((m) => m.id === matId);
    if (mat && Number(val) > 0) {
      setInCost(String(Math.round(Number(val) * mat.unitPrice)));
    }
    setInError("");
  };

  const handleStockInSubmit = (e) => {
    e.preventDefault();
    const qty = Number(inQty || 0);
    const cost = Number(inCost || 0);
    if (qty <= 0) {
      setInError("Enter a valid purchase quantity greater than 0.");
      return;
    }
    if (cost < 0) {
      setInError("Purchase cost cannot be negative.");
      return;
    }
    stockInMaterial({
      materialId: inMaterialId,
      quantity: qty,
      cost,
      date: inDate,
      note: inNote,
    });
    showToast(
      `Stock In: +${qty} ${selectedInMaterial?.unit || ""} ${selectedInMaterial?.name || ""}.`
    );
    setStockInOpen(false);
  };

  const openStockOutModal = (materialId = rawMaterials[0]?.id || "rm-1") => {
    setOutMaterialId(materialId);
    setOutQty("");
    setOutDate(getRelativeDate(0));
    setOutNote("");
    setOutError("");
    setStockOutOpen(true);
  };

  const handleStockOutSubmit = (e) => {
    e.preventDefault();
    const res = stockOutMaterial({
      materialId: outMaterialId,
      quantity: Number(outQty || 0),
      date: outDate,
      note: outNote,
    });
    if (!res.ok) {
      setOutError(res.error || "Invalid stock out quantity.");
      return;
    }
    showToast(
      `Stock Out: -${outQty} ${selectedOutMaterial?.unit || ""} ${selectedOutMaterial?.name || ""}.`
    );
    setStockOutOpen(false);
  };

  const openProductionModal = (productId = products[0]?.id || "prod-1") => {
    setProdId(productId);
    setProdQty("");
    setProdDate(getRelativeDate(0));
    setProdNote("");
    setProdError("");
    setProdModalOpen(true);
  };

  const handleProductionSubmit = (e) => {
    e.preventDefault();
    const qty = Number(prodQty || 0);
    if (qty <= 0) {
      setProdError("Enter baked batch quantity greater than 0.");
      return;
    }
    addProductProduction({
      productId: prodId,
      quantity: qty,
      date: prodDate,
      note: prodNote,
    });
    const prod = products.find((p) => p.id === prodId);
    showToast(`Added +${qty} ${prod?.unit || "pcs"} ${prod?.name || ""} to ready stock.`);
    setProdModalOpen(false);
  };

  const openWastageModal = (productId = products[0]?.id || "prod-1") => {
    setWasteProdId(productId);
    setWasteQty("");
    setWasteDate(getRelativeDate(0));
    setWasteReason("");
    setWasteError("");
    setWastageModalOpen(true);
  };

  const handleWastageSubmit = (e) => {
    e.preventDefault();
    const qty = Number(wasteQty || 0);
    const res = logProductWastage({
      productId: wasteProdId,
      quantity: qty,
      date: wasteDate,
      reason: wasteReason,
    });
    if (!res.ok) {
      setWasteError(res.error || "Invalid wastage quantity.");
      return;
    }
    const prod = products.find((p) => p.id === wasteProdId);
    showToast(
      `Logged -${qty} ${prod?.unit || "pcs"} ${prod?.name || ""} wastage/damage.`
    );
    setWastageModalOpen(false);
  };

  const openAddMaterialModal = () => {
    setEditingMatId(null);
    setMatName("");
    setMatUnit("kg");
    setMatStock("0");
    setMatMinAlert("10");
    setMatUnitPrice("0");
    setMatError("");
    setMatModalOpen(true);
  };

  const openEditMaterialModal = (mat) => {
    setEditingMatId(mat.id);
    setMatName(mat.name);
    setMatUnit(mat.unit);
    setMatStock(String(mat.currentStock));
    setMatMinAlert(String(mat.minAlertLevel));
    setMatUnitPrice(String(mat.unitPrice));
    setMatError("");
    setMatModalOpen(true);
  };

  const handleMaterialSubmit = (e) => {
    e.preventDefault();
    if (!matName.trim()) {
      setMatError("Material name is required.");
      return;
    }
    if (editingMatId) {
      updateRawMaterial(editingMatId, {
        name: matName,
        unit: matUnit,
        minAlertLevel: matMinAlert,
        unitPrice: matUnitPrice,
      });
      showToast(`Updated raw material: ${matName.trim()}.`);
    } else {
      addRawMaterial({
        name: matName,
        unit: matUnit,
        currentStock: matStock,
        minAlertLevel: matMinAlert,
        unitPrice: matUnitPrice,
      });
      showToast(`Added new raw material: ${matName.trim()}.`);
    }
    setMatModalOpen(false);
  };

  const openAddProductModal = () => {
    setEditingProdId(null);
    setItemName("");
    setItemCategory("Bread & Ruti");
    setItemPrice("0");
    setItemWholesalePrice("0");
    setItemReadyStock("0");
    setItemUnit("pcs");
    setItemError("");
    setItemModalOpen(true);
  };

  const openEditProductModal = (prod) => {
    setEditingProdId(prod.id);
    setItemName(prod.name);
    setItemCategory(prod.category);
    setItemPrice(String(prod.price));
    setItemWholesalePrice(String(prod.wholesalePrice ?? prod.price));
    setItemReadyStock(String(prod.readyStock));
    setItemUnit(prod.unit || "pcs");
    setItemError("");
    setItemModalOpen(true);
  };

  const handleProductSubmit = (e) => {
    e.preventDefault();
    if (!itemName.trim()) {
      setItemError("Product name is required.");
      return;
    }
    if (Number(itemPrice) <= 0) {
      setItemError("Retail price must be greater than ৳0.");
      return;
    }
    if (editingProdId) {
      updateProduct(editingProdId, {
        name: itemName,
        category: itemCategory,
        price: itemPrice,
        wholesalePrice: itemWholesalePrice,
        unit: itemUnit,
      });
      showToast(`Updated product: ${itemName.trim()}.`);
    } else {
      addProduct({
        name: itemName,
        category: itemCategory,
        price: itemPrice,
        wholesalePrice: itemWholesalePrice,
        readyStock: itemReadyStock,
        unit: itemUnit,
      });
      showToast(`Added new product: ${itemName.trim()}.`);
    }
    setItemModalOpen(false);
  };

  const selectedOutMaterial = rawMaterials.find((m) => m.id === outMaterialId);
  const selectedInMaterial = rawMaterials.find((m) => m.id === inMaterialId);

  return (
    <div className="space-y-6">
      {/* Top Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <p className="text-xs font-medium text-stone-500">
            Raw Material Stock Value
          </p>
          <p className="text-2xl font-bold text-stone-900 mt-1 tabular-nums">
            {formatBDT(totalRawValue)}
          </p>
        </div>
        <div
          className={`rounded-2xl border p-4 ${
            lowStockCount > 0
              ? "bg-rose-50/70 border-rose-200"
              : "bg-emerald-50/60 border-emerald-200"
          }`}
        >
          <p className="text-xs font-medium text-stone-600">
            Low Stock Raw Items
          </p>
          <p
            className={`text-2xl font-bold mt-1 tabular-nums ${
              lowStockCount > 0 ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            {lowStockCount}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <p className="text-xs font-medium text-stone-500">
            Ready Finished Products
          </p>
          <p className="text-2xl font-bold text-amber-800 mt-1 tabular-nums">
            {totalReadyUnits} <span className="text-xs font-medium">units</span>
          </p>
        </div>
      </section>

      {/* Tabs & Primary Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="inline-flex p-1 rounded-xl bg-stone-200/70">
          <button
            type="button"
            onClick={() => setActiveTab("materials")}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              activeTab === "materials"
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            Daily Raw Materials
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("products")}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
              activeTab === "products"
                ? "bg-white text-stone-900 shadow-xs"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            Finished Products
          </button>
        </div>

        {activeTab === "materials" ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openAddMaterialModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2A1A10] hover:bg-stone-800 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" /> New Material
            </button>
            <button
              type="button"
              onClick={() => openStockInModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <PackagePlus className="w-4 h-4" />+ Stock In (Purchase)
            </button>
            <button
              type="button"
              onClick={() => openStockOutModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <PackageMinus className="w-4 h-4" />- Stock Out (Kitchen Usage)
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openAddProductModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" /> New Product
            </button>
            <button
              type="button"
              onClick={() => openProductionModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2A1A10] hover:bg-stone-800 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <ChefHat className="w-4 h-4" />+ Add Daily Production
            </button>
            <button
              type="button"
              onClick={() => openWastageModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold transition-colors"
            >
              <AlertTriangle className="w-4 h-4" />- Log Wastage / Damage
            </button>
          </div>
        )}
      </div>

      {/* Tab 1: Daily Raw Materials */}
      {activeTab === "materials" && (
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            {/* Mobile Cards */}
            <div className="divide-y divide-stone-100 md:hidden">
              {rawMaterials.map((item) => {
                const isLow = item.currentStock < item.minAlertLevel;
                return (
                  <div key={item.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-stone-900">
                          {item.name}
                        </p>
                        <p className="text-xs text-stone-500">
                          Rate: {formatBDT(item.unitPrice)}/{item.unit} · Alert below{" "}
                          {item.minAlertLevel} {item.unit}
                        </p>
                      </div>
                      {isLow ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-800">
                          <AlertTriangle className="w-3 h-3" /> Low Stock
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3 h-3" /> In Stock
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="font-bold text-stone-900 tabular-nums">
                        {item.currentStock} {item.unit}
                      </span>
                      <div className="flex items-center gap-2 print:hidden">
                        <button
                          type="button"
                          onClick={() => openStockInModal(item.id)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"
                        >
                          + In
                        </button>
                        <button
                          type="button"
                          onClick={() => openStockOutModal(item.id)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200"
                        >
                          - Out
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-stone-50/80 border-b border-stone-200/80 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    <th className="py-3 px-5">Raw Material</th>
                    <th className="py-3 px-4 text-right">Current Stock</th>
                    <th className="py-3 px-4 text-right">Min Alert Level</th>
                    <th className="py-3 px-4 text-right">Unit Price</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-5 text-right print:hidden">
                      Quick Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {rawMaterials.map((item) => {
                    const isLow = item.currentStock < item.minAlertLevel;
                    return (
                      <tr key={item.id} className="hover:bg-amber-50/30">
                        <td className="py-3.5 px-5 font-semibold text-stone-900">
                          {item.name}
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold tabular-nums">
                          {item.currentStock} {item.unit}
                        </td>
                        <td className="py-3.5 px-4 text-right text-stone-500 tabular-nums">
                          {item.minAlertLevel} {item.unit}
                        </td>
                        <td className="py-3.5 px-4 text-right text-stone-700 tabular-nums">
                          {formatBDT(item.unitPrice)}/{item.unit}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          {isLow ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
                              <AlertTriangle className="w-3.5 h-3.5" /> Low Stock
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                              <CheckCircle2 className="w-3.5 h-3.5" /> In Stock
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-5 text-right space-x-1.5 print:hidden">
                          <button
                            type="button"
                            onClick={() => openStockInModal(item.id)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                          >
                            + Stock In
                          </button>
                          <button
                            type="button"
                            onClick={() => openStockOutModal(item.id)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200"
                          >
                            - Stock Out
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditMaterialModal(item)}
                            className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 align-middle"
                            aria-label="Edit material"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteRawMaterial(item.id);
                              showToast(`Deleted ${item.name}.`);
                            }}
                            className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 align-middle"
                            aria-label="Delete material"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Daily Material Logs */}
          <section className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100">
              <h2 className="text-sm font-bold text-stone-900">
                Daily Raw Material IN / OUT Ledger
              </h2>
              <p className="text-xs text-stone-500">
                Purchase expenses (IN) and kitchen usage deductions (OUT)
              </p>
            </div>
            <div className="divide-y divide-stone-100">
              {materialLogs.slice(0, 12).map((log) => (
                <div
                  key={log.id}
                  className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        log.type === "IN"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {log.type === "IN" ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-stone-900">
                        {log.materialName}{" "}
                        <span
                          className={`text-xs font-bold ${
                            log.type === "IN"
                              ? "text-emerald-700"
                              : "text-amber-800"
                          }`}
                        >
                          ({log.type === "IN" ? "+" : "-"}
                          {log.quantity} {log.unit})
                        </span>
                      </p>
                      <p className="text-xs text-stone-500">
                        {log.date} · {log.note}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    {log.type === "IN" ? (
                      <span className="text-sm font-bold text-stone-900 tabular-nums">
                        Expense: {formatBDT(log.cost)}
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-stone-500">
                        Kitchen Usage
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
          {/* Wastage & Damage Log */}
          <section className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 bg-rose-50/40">
              <h2 className="text-sm font-bold text-stone-900">
                Wastage & Damage Log
              </h2>
              <p className="text-xs text-stone-500">
                Expired, unsold, or damaged finished products deducted from ready stock
              </p>
            </div>
            {wastageLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-stone-500">
                No wastage or damage logged.
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {wastageLogs.slice(0, 15).map((log) => (
                  <div
                    key={log.id}
                    className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-rose-100 text-rose-700">
                        <AlertTriangle className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-stone-900">
                          {log.productName}{" "}
                          <span className="text-xs font-bold text-rose-700">
                            (-{log.quantity} {log.unit})
                          </span>
                        </p>
                        <p className="text-xs text-stone-500">
                          {log.date} · {log.reason}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-rose-700 tabular-nums shrink-0">
                      Est. Loss: {formatBDT(log.lossValue)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 2: Finished Products */}
      {activeTab === "products" && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((prod) => (
              <div
                key={prod.id}
                className="bg-white rounded-2xl border border-stone-200 p-5 shadow-xs flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-100 text-amber-900 mb-1.5">
                      {prod.category}
                    </span>
                    <h3 className="text-base font-bold text-stone-900">
                      {prod.name}
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Retail:{" "}
                      <strong className="text-stone-800">
                        {formatBDT(prod.price)}
                      </strong>
                      {prod.wholesalePrice ? (
                        <>
                          {" · "}Wholesale:{" "}
                          <strong className="text-stone-800">
                            {formatBDT(prod.wholesalePrice)}
                          </strong>
                        </>
                      ) : null}{" "}
                      / {prod.unit}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 print:hidden">
                    <button
                      type="button"
                      onClick={() => openEditProductModal(prod)}
                      className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100"
                      aria-label="Edit product"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteProduct(prod.id);
                        showToast(`Deleted ${prod.name}.`);
                      }}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50"
                      aria-label="Delete product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-stone-100">
                  <div>
                    <p className="text-[11px] text-stone-500">Ready Stock</p>
                    <p className="text-xl font-bold text-stone-900 tabular-nums">
                      {prod.readyStock}{" "}
                      <span className="text-xs font-medium text-stone-500">
                        {prod.unit}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openProductionModal(prod.id)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#2A1A10] hover:bg-stone-800 text-white text-xs font-semibold transition-colors print:hidden"
                  >
                    <ChefHat className="w-3.5 h-3.5" />+ Add Batch
                  </button>
                </div>
              </div>
            ))}
          </section>

          {/* Daily Production History Log */}
          <section className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100">
              <h2 className="text-sm font-bold text-stone-900">
                Daily Production History Log
              </h2>
              <p className="text-xs text-stone-500">
                Record of newly baked batches added to ready stock
              </p>
            </div>
            {productionLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-stone-500">
                No production batches logged yet.
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {productionLogs.slice(0, 15).map((log) => (
                  <div
                    key={log.id}
                    className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-emerald-100 text-emerald-700">
                        <ChefHat className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-stone-900">
                          {log.productName}{" "}
                          <span className="text-xs font-bold text-emerald-700">
                            (+{log.quantity} {log.unit})
                          </span>
                        </p>
                        <p className="text-xs text-stone-500">
                          {log.date} · {log.note}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-stone-500 shrink-0">
                      Baked Batch
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
          {/* Wastage & Damage Log */}
          <section className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 bg-rose-50/40">
              <h2 className="text-sm font-bold text-stone-900">
                Wastage & Damage Log
              </h2>
              <p className="text-xs text-stone-500">
                Expired, unsold, or damaged finished products deducted from ready stock
              </p>
            </div>
            {wastageLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-stone-500">
                No wastage or damage logged.
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {wastageLogs.slice(0, 15).map((log) => (
                  <div
                    key={log.id}
                    className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-rose-100 text-rose-700">
                        <AlertTriangle className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-stone-900">
                          {log.productName}{" "}
                          <span className="text-xs font-bold text-rose-700">
                            (-{log.quantity} {log.unit})
                          </span>
                        </p>
                        <p className="text-xs text-stone-500">
                          {log.date} · {log.reason}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-rose-700 tabular-nums shrink-0">
                      Est. Loss: {formatBDT(log.lossValue)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* + Stock In (Purchase) Modal */}
      <Modal
        isOpen={stockInOpen}
        onClose={() => setStockInOpen(false)}
        title="+ Stock In (Purchase)"
        subtitle="Add purchased raw materials and record daily expense."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleStockInSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Raw Material
            </label>
            <select
              value={inMaterialId}
              onChange={(e) => {
                const newId = e.target.value;
                setInMaterialId(newId);
                handleInQtyChange(inQty, newId);
              }}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
            >
              {rawMaterials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} (Current: {m.currentStock} {m.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Quantity ({selectedInMaterial?.unit || "unit"}) *
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={inQty}
                onChange={(e) => handleInQtyChange(e.target.value)}
                placeholder="e.g., 50"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Total Purchase Cost (৳) *
              </label>
              <input
                type="number"
                min="0"
                value={inCost}
                onChange={(e) => {
                  setInCost(e.target.value);
                  setInError("");
                }}
                placeholder="e.g., 3400"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm font-bold tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Purchase Date
              </label>
              <input
                type="date"
                value={inDate}
                onChange={(e) => setInDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Supplier / Note
              </label>
              <input
                type="text"
                value={inNote}
                onChange={(e) => setInNote(e.target.value)}
                placeholder="e.g., Chawk Bazar"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          {inError && (
            <p className="text-xs text-rose-700 font-medium">{inError}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStockInOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-300 text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700"
            >
              Add Stock & Log Expense
            </button>
          </div>
        </form>
      </Modal>

      {/* - Stock Out (Kitchen Usage) Modal */}
      <Modal
        isOpen={stockOutOpen}
        onClose={() => setStockOutOpen(false)}
        title="- Stock Out (Kitchen Usage)"
        subtitle="Deduct raw materials used in today's baking batches."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleStockOutSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Raw Material
            </label>
            <select
              value={outMaterialId}
              onChange={(e) => {
                setOutMaterialId(e.target.value);
                setOutError("");
              }}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
            >
              {rawMaterials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} (Available: {m.currentStock} {m.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Usage Qty ({selectedOutMaterial?.unit || "unit"}) *
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max={selectedOutMaterial?.currentStock}
                value={outQty}
                onChange={(e) => {
                  setOutQty(e.target.value);
                  setOutError("");
                }}
                placeholder="e.g., 10"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Usage Date
              </label>
              <input
                type="date"
                value={outDate}
                onChange={(e) => setOutDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Batch / Kitchen Note
            </label>
            <input
              type="text"
              value={outNote}
              onChange={(e) => setOutNote(e.target.value)}
              placeholder="e.g., Morning Milk Ruti & Pound Cake"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>

          {outError && (
            <p className="text-xs text-rose-700 font-medium">{outError}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStockOutOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-300 text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-sm font-bold bg-amber-600 text-white hover:bg-amber-700"
            >
              Deduct Kitchen Usage
            </button>
          </div>
        </form>
      </Modal>

      {/* + Add Daily Production Modal */}
      <Modal
        isOpen={prodModalOpen}
        onClose={() => setProdModalOpen(false)}
        title="+ Add Daily Production"
        subtitle="Add newly baked batches into ready-for-sale stock."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleProductionSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Finished Product
            </label>
            <select
              value={prodId}
              onChange={(e) => setProdId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Current Ready: {p.readyStock} {p.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Baked Batch Quantity *
              </label>
              <input
                type="number"
                min="1"
                value={prodQty}
                onChange={(e) => {
                  setProdQty(e.target.value);
                  setProdError("");
                }}
                placeholder="e.g., 40"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Batch Date
              </label>
              <input
                type="date"
                value={prodDate}
                onChange={(e) => setProdDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Shift / Batch Note
            </label>
            <input
              type="text"
              value={prodNote}
              onChange={(e) => setProdNote(e.target.value)}
              placeholder="e.g., Morning oven batch"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>

          {prodError && (
            <p className="text-xs text-rose-700 font-medium">{prodError}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setProdModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-300 text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-sm font-bold bg-[#2A1A10] text-white hover:bg-stone-800"
            >
              Add to Ready Stock
            </button>
          </div>
        </form>
      </Modal>

      {/* - Log Wastage / Damage Modal */}
      <Modal
        isOpen={wastageModalOpen}
        onClose={() => setWastageModalOpen(false)}
        title="- Log Wastage / Damage"
        subtitle="Deduct expired, unsold, or damaged products from ready stock."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleWastageSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Finished Product
            </label>
            <select
              value={wasteProdId}
              onChange={(e) => {
                setWasteProdId(e.target.value);
                setWasteError("");
              }}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (Ready: {p.readyStock} {p.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Wastage Qty *
              </label>
              <input
                type="number"
                min="1"
                value={wasteQty}
                onChange={(e) => {
                  setWasteQty(e.target.value);
                  setWasteError("");
                }}
                placeholder="e.g., 5"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Date
              </label>
              <input
                type="date"
                value={wasteDate}
                onChange={(e) => setWasteDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Reason
            </label>
            <input
              type="text"
              value={wasteReason}
              onChange={(e) => setWasteReason(e.target.value)}
              placeholder="e.g., End-of-day unsold / expired, Damaged in oven"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>

          {wasteError && (
            <p className="text-xs text-rose-700 font-medium">{wasteError}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setWastageModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-300 text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-sm font-bold bg-rose-600 text-white hover:bg-rose-700"
            >
              Log Wastage
            </button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Raw Material Modal */}
      <Modal
        isOpen={matModalOpen}
        onClose={() => setMatModalOpen(false)}
        title={editingMatId ? "Edit Raw Material" : "+ New Raw Material"}
        subtitle="Manage raw material name, unit, minimum alert level & rate."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleMaterialSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Material Name *
              </label>
              <input
                type="text"
                value={matName}
                onChange={(e) => {
                  setMatName(e.target.value);
                  setMatError("");
                }}
                placeholder="e.g., Egg (Dim)"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Unit
              </label>
              <input
                type="text"
                value={matUnit}
                onChange={(e) => setMatUnit(e.target.value)}
                placeholder="kg / L / pcs"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {!editingMatId && (
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Initial Stock
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={matStock}
                  onChange={(e) => setMatStock(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm tabular-nums"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Min Alert
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={matMinAlert}
                onChange={(e) => setMatMinAlert(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Unit Price (৳)
              </label>
              <input
                type="number"
                min="0"
                value={matUnitPrice}
                onChange={(e) => setMatUnitPrice(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm tabular-nums"
              />
            </div>
          </div>

          {matError && (
            <p className="text-xs text-rose-700 font-medium">{matError}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMatModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-300 text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-sm font-bold bg-[#2A1A10] text-white hover:bg-stone-800"
            >
              {editingMatId ? "Save Changes" : "Add Material"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Finished Product Modal */}
      <Modal
        isOpen={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={editingProdId ? "Edit Finished Product" : "+ New Finished Product"}
        subtitle="Set product name, category, retail/wholesale price & unit."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleProductSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Product Name *
            </label>
            <input
              type="text"
              value={itemName}
              onChange={(e) => {
                setItemName(e.target.value);
                setItemError("");
              }}
              placeholder="e.g., Butter Bun"
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Category
              </label>
              <input
                type="text"
                value={itemCategory}
                onChange={(e) => setItemCategory(e.target.value)}
                placeholder="Bread & Ruti / Cakes"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Unit
              </label>
              <input
                type="text"
                value={itemUnit}
                onChange={(e) => setItemUnit(e.target.value)}
                placeholder="pcs / pkt / box"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Retail (৳) *
              </label>
              <input
                type="number"
                min="1"
                value={itemPrice}
                onChange={(e) => {
                  setItemPrice(e.target.value);
                  setItemError("");
                }}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Wholesale (৳)
              </label>
              <input
                type="number"
                min="0"
                value={itemWholesalePrice}
                onChange={(e) => setItemWholesalePrice(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm tabular-nums"
              />
            </div>
            {!editingProdId && (
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Initial Stock
                </label>
                <input
                  type="number"
                  min="0"
                  value={itemReadyStock}
                  onChange={(e) => setItemReadyStock(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm tabular-nums"
                />
              </div>
            )}
          </div>

          {itemError && (
            <p className="text-xs text-rose-700 font-medium">{itemError}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setItemModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-300 text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-sm font-bold bg-[#2A1A10] text-white hover:bg-stone-800"
            >
              {editingProdId ? "Save Changes" : "Add Product"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
