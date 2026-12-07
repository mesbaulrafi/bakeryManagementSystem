import mongoose from "mongoose";

const BakeryStateSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "main" },
    rawMaterials: { type: Array, default: [] },
    materialLogs: { type: Array, default: [] },
    products: { type: Array, default: [] },
    productionLogs: { type: Array, default: [] },
    wastageLogs: { type: Array, default: [] },
    doughRecipes: { type: Array, default: [] },
    dailyDoughLogs: { type: Array, default: [] },
    staff: { type: Array, default: [] },
    shops: { type: Array, default: [] },
    sales: { type: Array, default: [] },
    dailyExpenses: { type: Array, default: [] },
    salarySettlements: { type: Array, default: [] },
    shopProfile: { type: Object, default: {} },
    language: { type: String, default: "en" },
    updatedAt: { type: String, default: () => new Date().toISOString() },
  },
  { minimize: false }
);

const BakeryState =
  mongoose.models.BakeryState || mongoose.model("BakeryState", BakeryStateSchema);

export function formatLocalDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getRelativeDate(daysAgo = 0) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return formatLocalDate(d);
}

export function buildDefaultDb() {
  const today = getRelativeDate(0);
  const yesterday = getRelativeDate(1);

  return {
    rawMaterials: [
      { id: "rm-1", name: "Moyda (Flour)", unit: "kg", currentStock: 145, minAlertLevel: 50, unitPrice: 68 },
      { id: "rm-2", name: "Chini (Sugar)", unit: "kg", currentStock: 62, minAlertLevel: 25, unitPrice: 130 },
      { id: "rm-3", name: "Soybean Oil", unit: "L", currentStock: 34, minAlertLevel: 15, unitPrice: 175 },
      { id: "rm-4", name: "Yeast & Baking Powder", unit: "kg", currentStock: 3.5, minAlertLevel: 6, unitPrice: 520 },
      { id: "rm-5", name: "Butter", unit: "kg", currentStock: 4, minAlertLevel: 8, unitPrice: 780 },
      { id: "rm-6", name: "Packaging Boxes", unit: "pcs", currentStock: 65, minAlertLevel: 120, unitPrice: 18 },
    ],
    materialLogs: [
      { id: "ml-1", materialId: "rm-1", materialName: "Moyda (Flour)", type: "IN", quantity: 100, unit: "kg", cost: 6800, date: today, note: "Noor Flour Mills" },
      { id: "ml-2", materialId: "rm-2", materialName: "Chini (Sugar)", type: "IN", quantity: 25, unit: "kg", cost: 3250, date: today, note: "Chawk Bazar wholesale" },
    ],
    products: [
      { id: "prod-1", name: "Special Milk Ruti", category: "Bread & Ruti", price: 60, wholesalePrice: 52, readyStock: 85, unit: "pcs" },
      { id: "prod-2", name: "Plain Pound Cake (500g)", category: "Cakes", price: 260, wholesalePrice: 230, readyStock: 28, unit: "pcs" },
      { id: "prod-3", name: "Chocolate Pastry", category: "Pastry", price: 95, wholesalePrice: 82, readyStock: 42, unit: "pcs" },
      { id: "prod-4", name: "Toast Biscuit (Packet)", category: "Biscuits", price: 110, wholesalePrice: 95, readyStock: 64, unit: "pkt" },
      { id: "prod-5", name: "Bun Ruti", category: "Bread & Ruti", price: 25, wholesalePrice: 20, readyStock: 120, unit: "pcs" },
    ],
    productionLogs: [],
    wastageLogs: [],
    doughRecipes: [
      {
        id: "dr-1",
        name: "রুটি খামির (Ruti Khamir)",
        category: "Bread & Ruti",
        ingredients: [
          { materialId: "rm-1", quantity: 45 },
          { materialId: "rm-2", quantity: 10 },
          { materialId: "rm-3", quantity: 3 },
          { materialId: "rm-4", quantity: 1 },
        ],
      },
    ],
    dailyDoughLogs: [],
    staff: [
      { id: "st-1", name: "Md. Rafiqul Islam", phone: "01712-345610", role: "Head Baker", shift: "Morning: 6:00 AM – 2:00 PM", todayTask: "Dough Mixing & Oven", presentToday: true, dailySalary: 950, presentDaysLast7: 6, advancesLast7Days: [] },
    ],
    shops: [
      { id: "shop-1", shopName: "Bismillah General Store", proprietorName: "Md. Hannan Mia", phone: "01711-223344", area: "Mirpur-10" },
      { id: "shop-2", shopName: "Mayer Doa Bakery & Tea Stall", proprietorName: "Karim Uddin", phone: "01915-334455", area: "Mohammadpur" },
    ],
    sales: [
      {
        id: "ORD-1041",
        shopId: "shop-1",
        shopName: "Bismillah General Store",
        phone: "01711-223344",
        area: "Mirpur-10",
        items: [{ productId: "prod-1", name: "Special Milk Ruti", qty: 30, price: 52 }],
        totalBill: 1560,
        paidAmount: 1000,
        dueAmount: 560,
        date: yesterday,
        paymentHistory: [{ id: "pay-1", date: yesterday, amount: 1000, note: "Initial payment" }],
      },
    ],
    dailyExpenses: [],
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

export async function connectDB() {
  if (mongoose.connection.readyState >= 1) return;
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error("MONGO_URI is not defined in .env");
  }
  await mongoose.connect(uri);
  console.log("Connected to MongoDB Atlas");
}

export async function readDb() {
  await connectDB();
  let doc = await BakeryState.findOne({ key: "main" }).lean();
  if (!doc) {
    const fresh = buildDefaultDb();
    doc = await writeDb(fresh);
  }
  return doc;
}

export async function writeDb(data) {
  await connectDB();
  const payload = {
    ...data,
    key: "main",
    updatedAt: new Date().toISOString(),
  };
  delete payload._id;
  delete payload.__v;
  const updated = await BakeryState.findOneAndUpdate(
    { key: "main" },
    { $set: payload },
    { upsert: true, new: true, lean: true }
  );
  return updated;
}

export async function resetDb() {
  return writeDb(buildDefaultDb());
}
