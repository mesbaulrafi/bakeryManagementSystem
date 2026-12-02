import fs from "fs/promises";
import path from "path";
import { createInitialBakeryData } from "@/data/bakeryMockData";

const DB_PATH = path.join(process.cwd(), "data", "db.json");

function buildDefaultDb() {
  const initial = createInitialBakeryData();
  return {
    ...initial,
    salarySettlements: [],
    shopProfile: {
      name: "Sonar Bangla Bakery",
      tagline: "Fresh Bread, Cakes & Confectionery",
      address: "Dhaka, Bangladesh",
      phone: "01700-000000",
    },
    language: "en",
    updatedAt: new Date().toISOString(),
  };
}

export async function readDb() {
  try {
    const raw = await fs.readFile(DB_PATH, "utf-8");
    return JSON.parse(raw);
  } catch {
    const fresh = buildDefaultDb();
    await writeDb(fresh);
    return fresh;
  }
}

export async function writeDb(data) {
  const payload = {
    ...data,
    updatedAt: new Date().toISOString(),
  };
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(payload, null, 2), "utf-8");
  return payload;
}

export async function resetDb() {
  const fresh = buildDefaultDb();
  return writeDb(fresh);
}
