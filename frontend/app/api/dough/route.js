import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({
    ok: true,
    doughRecipes: db.doughRecipes || [],
    dailyDoughLogs: db.dailyDoughLogs || [],
  });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { action } = body || {};
    const db = await readDb();

    if (action === "addRecipe") {
      const { name, category, ingredients } = body;
      const clean = (ingredients || []).filter(
        (i) => i.materialId && Number(i.quantity) > 0
      );
      if (!name?.trim() || clean.length === 0) {
        return NextResponse.json(
          { ok: false, error: "Recipe name and ingredients required." },
          { status: 400 }
        );
      }
      const newRecipe = {
        id: `dr-${Date.now()}`,
        name: name.trim(),
        category: category?.trim() || "Bread & Ruti",
        ingredients: clean.map((i) => ({
          materialId: i.materialId,
          quantity: Number(i.quantity),
        })),
      };
      await writeDb({
        ...db,
        doughRecipes: [...(db.doughRecipes || []), newRecipe],
      });
      return NextResponse.json({ ok: true, recipe: newRecipe }, { status: 201 });
    }

    return NextResponse.json(
      { ok: false, error: "Invalid dough action." },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Server error" },
      { status: 500 }
    );
  }
}
