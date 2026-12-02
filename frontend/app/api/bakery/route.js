import { NextResponse } from "next/server";
import { readDb, writeDb, resetDb } from "@/lib/db";

export async function GET() {
  const db = await readDb();
  return NextResponse.json({ ok: true, data: db });
}

export async function POST(request) {
  try {
    const body = await request.json();
    if (body?.action === "reset") {
      const fresh = await resetDb();
      return NextResponse.json({ ok: true, data: fresh });
    }
    if (body?.action === "restore" && body?.data) {
      const current = await readDb();
      const restored = await writeDb({ ...current, ...body.data });
      return NextResponse.json({ ok: true, data: restored });
    }
    return NextResponse.json(
      { ok: false, error: "Invalid action. Use 'reset' or 'restore'." },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Server error" },
      { status: 500 }
    );
  }
}
