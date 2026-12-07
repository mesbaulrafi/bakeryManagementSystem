"use client";

import { useState, useMemo } from "react";
import {
  Wheat,
  Plus,
  Minus,
  CheckCircle2,
  AlertTriangle,
  Printer,
  Pencil,
  Trash2,
} from "lucide-react";
import { useBakeryStore, formatBDT } from "@/store/useBakeryStore";
import { getRelativeDate } from "@/data/bakeryMockData";
import { getTranslator } from "@/data/translations";
import Modal from "@/components/Modal";

export default function DoughPage() {
  const rawMaterials = useBakeryStore((s) => s.rawMaterials);
  const doughRecipes = useBakeryStore((s) => s.doughRecipes) || [];
  const dailyDoughLogs = useBakeryStore((s) => s.dailyDoughLogs) || [];
  const confirmDoughBatch = useBakeryStore((s) => s.confirmDoughBatch);
  const addDoughRecipe = useBakeryStore((s) => s.addDoughRecipe);
  const updateDoughRecipe = useBakeryStore((s) => s.updateDoughRecipe);
  const deleteDoughRecipe = useBakeryStore((s) => s.deleteDoughRecipe);
  const showToast = useBakeryStore((s) => s.showToast);
  const language = useBakeryStore((s) => s.language) || "en";
  const t = getTranslator(language);

  const today = getRelativeDate(0);

  // Batch counts keyed by recipeId
  const [batchCounts, setBatchCounts] = useState({});
  const [batchError, setBatchError] = useState("");

  // Create / Edit Recipe Modal State
  const [recipeModalOpen, setRecipeModalOpen] = useState(false);
  const [editingRecipeId, setEditingRecipeId] = useState(null);
  const [recipeName, setRecipeName] = useState("");
  const [recipeCategory, setRecipeCategory] = useState("Bread & Ruti");
  const [recipeIngredients, setRecipeIngredients] = useState([
    { materialId: "rm-1", quantity: "40" },
  ]);
  const [recipeError, setRecipeError] = useState("");

  const setRecipeCount = (recipeId, val) => {
    const num = Math.max(0, Number(val || 0));
    setBatchCounts((prev) => ({ ...prev, [recipeId]: num }));
    setBatchError("");
  };

  // Live Ingredient Preview calculation
  const preview = useMemo(() => {
    const usageMap = new Map();
    let totalBatches = 0;

    for (const recipe of doughRecipes) {
      const count = Number(batchCounts[recipe.id] || 0);
      if (count <= 0) continue;
      totalBatches += count;
      for (const ing of recipe.ingredients) {
        const prev = usageMap.get(ing.materialId) || 0;
        usageMap.set(
          ing.materialId,
          Number((prev + ing.quantity * count).toFixed(2))
        );
      }
    }

    const rows = [];
    let hasInsufficient = false;
    let totalEstimatedCost = 0;

    for (const [materialId, requiredQty] of usageMap.entries()) {
      const mat = rawMaterials.find((m) => m.id === materialId);
      if (!mat) continue;
      const isInsufficient = requiredQty > mat.currentStock;
      if (isInsufficient) hasInsufficient = true;
      const estCost = Math.round(requiredQty * Number(mat.unitPrice || 0));
      totalEstimatedCost += estCost;
      rows.push({
        materialId,
        name: mat.name,
        unit: mat.unit,
        requiredQty,
        availableStock: mat.currentStock,
        isInsufficient,
        estCost,
      });
    }

    return {
      totalBatches,
      rows,
      hasInsufficient,
      totalEstimatedCost,
    };
  }, [doughRecipes, batchCounts, rawMaterials]);

  const handleConfirmBatch = async () => {
    setBatchError("");
    if (preview.totalBatches <= 0) {
      setBatchError("কমপক্ষে ১টি খামিরের কাজ (batch) সিলেক্ট করুন।");
      return;
    }
    if (preview.hasInsufficient) {
      setBatchError(
        "প্রয়োজনীয় কাঁচামাল বর্তমান স্টকের চেয়ে বেশি! অনুগ্রহ করে স্টক ইন করুন বা কাজের সংখ্যা কমান।"
      );
      return;
    }

    const entries = Object.entries(batchCounts)
      .filter(([, count]) => Number(count) > 0)
      .map(([recipeId, batchCount]) => ({
        recipeId,
        batchCount: Number(batchCount),
      }));

    const res = await confirmDoughBatch({ date: today, entries });
    if (!res?.ok) {
      setBatchError(res?.error || "Dough batch confirmation failed.");
      return;
    }

    setBatchCounts({});
    showToast(
      `Confirmed ${res.log.totalBatchCount} dough batch(es) & deducted raw materials.`
    );
  };

  // Today's aggregated dough consumption summary
  const todaysSummary = useMemo(() => {
    const todaysLogs = dailyDoughLogs.filter((l) => l.date === today);
    const byRecipe = new Map();
    const byMaterial = new Map();
    let totalBatches = 0;
    let grandTotalCost = 0;

    for (const log of todaysLogs) {
      totalBatches += Number(log.totalBatchCount || 0);
      grandTotalCost += Number(log.grandTotalCost || 0);

      for (const e of log.entries || []) {
        byRecipe.set(
          e.recipeName,
          (byRecipe.get(e.recipeName) || 0) + Number(e.batchCount || 0)
        );
      }

      for (const m of log.totalMaterialsUsed || []) {
        const prev = byMaterial.get(m.materialId) || {
          materialId: m.materialId,
          name: m.name,
          unit: m.unit,
          totalQty: 0,
          totalCost: 0,
        };
        prev.totalQty = Number((prev.totalQty + Number(m.totalQty || 0)).toFixed(2));
        prev.totalCost += Number(m.totalCost || 0);
        byMaterial.set(m.materialId, prev);
      }
    }

    return {
      logCount: todaysLogs.length,
      totalBatches,
      grandTotalCost,
      recipeBreakdown: Array.from(byRecipe.entries()).map(([name, count]) => ({
        name,
        count,
      })),
      materialTotals: Array.from(byMaterial.values()),
    };
  }, [dailyDoughLogs, today]);

  // Recipe Modal Handlers
  const openCreateRecipeModal = () => {
    setEditingRecipeId(null);
    setRecipeName("");
    setRecipeCategory("Bread & Ruti");
    setRecipeIngredients([
      { materialId: rawMaterials[0]?.id || "rm-1", quantity: "40" },
    ]);
    setRecipeError("");
    setRecipeModalOpen(true);
  };

  const openEditRecipeModal = (recipe) => {
    setEditingRecipeId(recipe.id);
    setRecipeName(recipe.name);
    setRecipeCategory(recipe.category || "Bread & Ruti");
    setRecipeIngredients(
      recipe.ingredients.map((i) => ({
        materialId: i.materialId,
        quantity: String(i.quantity),
      }))
    );
    setRecipeError("");
    setRecipeModalOpen(true);
  };

  const handleAddIngredientRow = () => {
    setRecipeIngredients((prev) => [
      ...prev,
      { materialId: rawMaterials[0]?.id || "rm-1", quantity: "1" },
    ]);
  };

  const handleRemoveIngredientRow = (idx) => {
    if (recipeIngredients.length <= 1) return;
    setRecipeIngredients((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleRecipeSubmit = (e) => {
    e.preventDefault();
    if (!recipeName.trim()) {
      setRecipeError("Recipe name is required.");
      return;
    }
    const validIngs = recipeIngredients.filter(
      (i) => i.materialId && Number(i.quantity) > 0
    );
    if (validIngs.length === 0) {
      setRecipeError("Add at least one ingredient with quantity > 0.");
      return;
    }

    if (editingRecipeId) {
      updateDoughRecipe(editingRecipeId, {
        name: recipeName,
        category: recipeCategory,
        ingredients: validIngs,
      });
      showToast(`Updated recipe: ${recipeName.trim()}.`);
    } else {
      addDoughRecipe({
        name: recipeName,
        category: recipeCategory,
        ingredients: validIngs,
      });
      showToast(`Created new dough recipe: ${recipeName.trim()}.`);
    }
    setRecipeModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-stone-900">
            {t("morningBatchEntry")}
          </h2>
          <p className="text-xs text-stone-500">
            {t("morningBatchSub")}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateRecipeModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2A1A10] hover:bg-stone-800 text-white text-xs sm:text-sm font-semibold transition-colors"
        >
          <Plus className="w-4 h-4" />{t("newDoughRecipe")}
        </button>
      </div>

      {/* A. Morning Batch Entry + Live Ingredient Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start print:hidden">
        {/* Dough Recipe Cards */}
        <section className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {doughRecipes.map((recipe) => {
            const count = Number(batchCounts[recipe.id] || 0);
            return (
              <div
                key={recipe.id}
                className={`bg-white rounded-2xl border p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-4 transition-colors ${
                  count > 0
                    ? "border-amber-400 ring-1 ring-amber-300/60"
                    : "border-stone-200"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-100 text-amber-900 mb-1.5">
                        {recipe.category}
                      </span>
                      <h3 className="text-base font-bold text-stone-900">
                        {recipe.name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditRecipeModal(recipe)}
                        className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100"
                        aria-label="Edit recipe"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteDoughRecipe(recipe.id);
                          showToast(`Deleted recipe ${recipe.name}.`);
                        }}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50"
                        aria-label="Delete recipe"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* 1-Batch Formula */}
                  <div className="mt-3 p-2.5 rounded-xl bg-stone-50 border border-stone-200/80 space-y-1">
                    <p className="text-[11px] font-semibold text-stone-500">
                      {t("oneBatchFormula")}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {recipe.ingredients.map((ing) => {
                        const mat = rawMaterials.find(
                          (m) => m.id === ing.materialId
                        );
                        if (!mat) return null;
                        return (
                          <span
                            key={ing.materialId}
                            className="px-2 py-0.5 rounded-md bg-white border border-stone-200 text-[11px] text-stone-700"
                          >
                            {mat.name.split(" (")[0]}:{" "}
                            <strong>
                              {ing.quantity} {mat.unit}
                            </strong>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Stepper & Number Input */}
                <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                  <span className="text-xs font-semibold text-stone-700">
                    {t("howManyBatches")}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRecipeCount(recipe.id, count - 1)}
                      className="w-8 h-8 rounded-lg border border-stone-300 bg-stone-50 hover:bg-stone-100 flex items-center justify-center text-stone-700"
                      aria-label="Decrease batch"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min="0"
                      value={count}
                      onChange={(e) => setRecipeCount(recipe.id, e.target.value)}
                      className="w-14 h-8 text-center rounded-lg border border-stone-300 text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <button
                      type="button"
                      onClick={() => setRecipeCount(recipe.id, count + 1)}
                      className="w-8 h-8 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 flex items-center justify-center text-amber-900"
                      aria-label="Increase batch"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Live Ingredient Preview Panel */}
        <section className="xl:col-span-5 bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-stone-100 bg-amber-50/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wheat className="w-4 h-4 text-amber-700" />
              <h3 className="text-sm font-bold text-stone-900">
                {t("liveIngredientPreview")}
              </h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900">
              {preview.totalBatches} {t("batchesUnit")}
            </span>
          </div>

          <div className="p-5 space-y-4">
            {preview.rows.length === 0 ? (
              <p className="text-xs text-stone-500 text-center py-6">
                {t("selectBatchesPrompt")}
              </p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-stone-200 text-stone-500">
                        <th className="py-2">{t("rawMaterialCol")}</th>
                        <th className="py-2 text-right">{t("neededCol")}</th>
                        <th className="py-2 text-right">{t("availableCol")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {preview.rows.map((row) => (
                        <tr
                          key={row.materialId}
                          className={
                            row.isInsufficient ? "bg-rose-50/80" : ""
                          }
                        >
                          <td className="py-2.5 font-semibold text-stone-900">
                            {row.name}
                          </td>
                          <td
                            className={`py-2.5 text-right font-bold tabular-nums ${
                              row.isInsufficient
                                ? "text-rose-700"
                                : "text-stone-900"
                            }`}
                          >
                            {row.requiredQty} {row.unit}
                          </td>
                          <td
                            className={`py-2.5 text-right tabular-nums ${
                              row.isInsufficient
                                ? "text-rose-700 font-bold"
                                : "text-emerald-700 font-medium"
                            }`}
                          >
                            {row.availableStock} {row.unit}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between text-xs">
                  <span className="font-semibold text-stone-600">
                    {t("estMaterialCost")}
                  </span>
                  <span className="text-sm font-bold text-stone-900 tabular-nums">
                    {formatBDT(preview.totalEstimatedCost)}
                  </span>
                </div>
              </>
            )}

            {batchError && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{batchError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleConfirmBatch}
              disabled={preview.totalBatches <= 0 || preview.hasInsufficient}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-stone-300 disabled:cursor-not-allowed text-white text-sm font-bold transition-colors flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {t("confirmDeductStock")}
            </button>
          </div>
        </section>
      </div>

      {/* B. Today's Total Material Consumption Summary */}
      <section className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-100 bg-amber-50/40 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-stone-900">
              {t("todaysDoughSummary")}
            </h2>
            <p className="text-xs text-stone-500">
              {today} · {todaysSummary.totalBatches} {t("batchesUnit")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 print:hidden"
          >
            <Printer className="w-3.5 h-3.5" /> {t("printSummary")}
          </button>
        </div>

        <div className="p-5 space-y-4">
          {todaysSummary.totalBatches === 0 ? (
            <p className="text-sm text-stone-500 text-center py-6">
              {t("noDoughToday")}
            </p>
          ) : (
            <>
              {/* Breakdown by dough type */}
              <div className="flex flex-wrap gap-2">
                {todaysSummary.recipeBreakdown.map((item) => (
                  <span
                    key={item.name}
                    className="px-3 py-1.5 rounded-xl bg-amber-100/80 text-amber-950 text-xs font-bold border border-amber-200"
                  >
                    {item.name}: {item.count} কাজ
                  </span>
                ))}
                <span className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-bold border border-emerald-200">
                  মোট: {todaysSummary.totalBatches}টি খামির ({formatBDT(todaysSummary.grandTotalCost)})
                </span>
              </div>

              {/* Aggregated Raw Materials Used Today */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {todaysSummary.materialTotals.map((m) => (
                  <div
                    key={m.materialId}
                    className="p-3.5 rounded-xl bg-stone-50 border border-stone-200"
                  >
                    <p className="text-xs font-medium text-stone-500">
                      {m.name}
                    </p>
                    <p className="text-lg font-bold text-stone-900 mt-1 tabular-nums">
                      {m.totalQty} {m.unit}
                    </p>
                    <p className="text-xs font-semibold text-amber-800 mt-0.5 tabular-nums">
                      খরচ: {formatBDT(m.totalCost)}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* C. Create / Edit Dough Recipe Modal */}
      <Modal
        isOpen={recipeModalOpen}
        onClose={() => setRecipeModalOpen(false)}
        title={
          editingRecipeId
            ? "Edit Dough Recipe"
            : "+ নতুন খামির রেসিপি তৈরি"
        }
        subtitle="১টি খামিরের (1 standard batch) জন্য প্রয়োজনীয় কাঁচামালের পরিমাণ সেট করুন।"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleRecipeSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Recipe Name *
              </label>
              <input
                type="text"
                value={recipeName}
                onChange={(e) => {
                  setRecipeName(e.target.value);
                  setRecipeError("");
                }}
                placeholder="e.g., কেক খামির (Cake Khamir)"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Category
              </label>
              <input
                type="text"
                value={recipeCategory}
                onChange={(e) => setRecipeCategory(e.target.value)}
                placeholder="Bread & Ruti / Cakes"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-stone-700">
                1-Batch Ingredients
              </label>
              <button
                type="button"
                onClick={handleAddIngredientRow}
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-900"
              >
                <Plus className="w-3.5 h-3.5" /> Add Ingredient
              </button>
            </div>

            <div className="space-y-2">
              {recipeIngredients.map((ing, idx) => {
                const mat = rawMaterials.find((m) => m.id === ing.materialId);
                return (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      value={ing.materialId}
                      onChange={(e) =>
                        setRecipeIngredients((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, materialId: e.target.value }
                              : row
                          )
                        )
                      }
                      className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
                    >
                      {rawMaterials.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.unit})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      value={ing.quantity}
                      onChange={(e) =>
                        setRecipeIngredients((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, quantity: e.target.value }
                              : row
                          )
                        )
                      }
                      className="w-24 px-3 py-2 rounded-xl border border-stone-300 text-sm font-bold tabular-nums"
                      placeholder={mat?.unit || "qty"}
                    />
                    {recipeIngredients.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveIngredientRow(idx)}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                        aria-label="Remove ingredient"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {recipeError && (
            <p className="text-xs text-rose-700 font-medium">{recipeError}</p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRecipeModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-stone-300 text-stone-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-sm font-bold bg-[#2A1A10] text-white hover:bg-stone-800"
            >
              {editingRecipeId ? "Save Recipe" : "Create Recipe"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
