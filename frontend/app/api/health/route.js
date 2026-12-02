import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({
    ok: true,
    service: "bakery-management-api",
    timestamp: new Date().toISOString(),
    counts: {
      rawMaterials: db.rawMaterials?.length || 0,
      products: db.products?.length || 0,
      shops: db.shops?.length || 0,
      sales: db.sales?.length || 0,
      staff: db.staff?.length || 0,
      doughRecipes: db.doughRecipes?.length || 0,
    },
  });
}
