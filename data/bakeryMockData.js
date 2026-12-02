// Helper to format a Date object as local YYYY-MM-DD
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

export const SHIFTS = [
  "Morning: 6:00 AM – 2:00 PM",
  "Evening: 2:00 PM – 10:00 PM",
  "Night: 10:00 PM – 6:00 AM",
];

export const STAFF_ROLES = [
  "Head Baker",
  "Cake Decorator",
  "Oven Operator",
  "Helper & Delivery",
];

export const EXPENSE_CATEGORIES = [
  "Gas & Electricity",
  "Delivery Fuel / Van",
  "Staff Nasta & Tea",
  "Shop Rent",
  "Packaging & Misc",
  "Equipment / Repair",
];

export function createInitialBakeryData() {
  const today = getRelativeDate(0);
  const yesterday = getRelativeDate(1);
  const twoDaysAgo = getRelativeDate(2);
  const threeDaysAgo = getRelativeDate(3);
  const fourDaysAgo = getRelativeDate(4);
  const fiveDaysAgo = getRelativeDate(5);

  const rawMaterials = [
    {
      id: "rm-1",
      name: "Moyda (Flour)",
      unit: "kg",
      currentStock: 145,
      minAlertLevel: 50,
      unitPrice: 68,
    },
    {
      id: "rm-2",
      name: "Chini (Sugar)",
      unit: "kg",
      currentStock: 62,
      minAlertLevel: 25,
      unitPrice: 130,
    },
    {
      id: "rm-3",
      name: "Soybean Oil",
      unit: "L",
      currentStock: 34,
      minAlertLevel: 15,
      unitPrice: 175,
    },
    {
      id: "rm-4",
      name: "Yeast & Baking Powder",
      unit: "kg",
      currentStock: 3.5,
      minAlertLevel: 6,
      unitPrice: 520,
    },
    {
      id: "rm-5",
      name: "Butter",
      unit: "kg",
      currentStock: 4,
      minAlertLevel: 8,
      unitPrice: 780,
    },
    {
      id: "rm-6",
      name: "Packaging Boxes",
      unit: "pcs",
      currentStock: 65,
      minAlertLevel: 120,
      unitPrice: 18,
    },
  ];

  const materialLogs = [
    {
      id: "ml-1",
      materialId: "rm-1",
      materialName: "Moyda (Flour)",
      type: "IN",
      quantity: 100,
      unit: "kg",
      cost: 6800,
      date: today,
      note: "Noor Flour Mills (2x 50kg sacks)",
    },
    {
      id: "ml-2",
      materialId: "rm-2",
      materialName: "Chini (Sugar)",
      type: "IN",
      quantity: 25,
      unit: "kg",
      cost: 3250,
      date: today,
      note: "Chawk Bazar wholesale purchase",
    },
    {
      id: "ml-3",
      materialId: "rm-1",
      materialName: "Moyda (Flour)",
      type: "OUT",
      quantity: 35,
      unit: "kg",
      cost: 0,
      date: today,
      note: "Morning Milk Ruti & Bun batch",
    },
    {
      id: "ml-4",
      materialId: "rm-5",
      materialName: "Butter",
      type: "OUT",
      quantity: 3,
      unit: "kg",
      cost: 0,
      date: today,
      note: "Pound Cake & Pastry kitchen usage",
    },
    {
      id: "ml-5",
      materialId: "rm-3",
      materialName: "Soybean Oil",
      type: "IN",
      quantity: 20,
      unit: "L",
      cost: 3500,
      date: yesterday,
      note: "Fresh 5L x 4 bottles",
    },
    {
      id: "ml-6",
      materialId: "rm-6",
      materialName: "Packaging Boxes",
      type: "OUT",
      quantity: 45,
      unit: "pcs",
      cost: 0,
      date: yesterday,
      note: "Wholesale cake & biscuit dispatch",
    },
  ];

  const products = [
    {
      id: "prod-1",
      name: "Special Milk Ruti",
      category: "Bread & Ruti",
      price: 60,
      wholesalePrice: 52,
      readyStock: 85,
      unit: "pcs",
    },
    {
      id: "prod-2",
      name: "Plain Pound Cake (500g)",
      category: "Cakes",
      price: 260,
      wholesalePrice: 230,
      readyStock: 28,
      unit: "pcs",
    },
    {
      id: "prod-3",
      name: "Chocolate Pastry",
      category: "Pastry",
      price: 95,
      wholesalePrice: 82,
      readyStock: 42,
      unit: "pcs",
    },
    {
      id: "prod-4",
      name: "Toast Biscuit (Packet)",
      category: "Biscuits",
      price: 110,
      wholesalePrice: 95,
      readyStock: 64,
      unit: "pkt",
    },
    {
      id: "prod-5",
      name: "Bun Ruti",
      category: "Bread & Ruti",
      price: 25,
      wholesalePrice: 20,
      readyStock: 120,
      unit: "pcs",
    },
  ];

  const productionLogs = [
    {
      id: "pl-1",
      productId: "prod-1",
      productName: "Special Milk Ruti",
      quantity: 60,
      unit: "pcs",
      date: today,
      note: "Morning oven batch",
    },
    {
      id: "pl-2",
      productId: "prod-2",
      productName: "Plain Pound Cake (500g)",
      quantity: 20,
      unit: "pcs",
      date: today,
      note: "Morning cake batch",
    },
    {
      id: "pl-3",
      productId: "prod-5",
      productName: "Bun Ruti",
      quantity: 80,
      unit: "pcs",
      date: yesterday,
      note: "Evening tea-stall dispatch batch",
    },
  ];

  const staff = [
    {
      id: "st-1",
      name: "Md. Rafiqul Islam",
      phone: "01712-345610",
      role: "Head Baker",
      shift: "Morning: 6:00 AM – 2:00 PM",
      todayTask: "Dough Mixing & Oven",
      presentToday: true,
      dailySalary: 950,
      weeklyAttendance: { sat: true, sun: true, mon: true, tue: true, wed: true, thu: true, fri: false },
      advancesLast7Days: [
        { id: "adv-1", date: threeDaysAgo, amount: 800, note: "Family bazar kharcha" },
        { id: "adv-2", date: yesterday, amount: 500, note: "Mobile & lunch cash" },
      ],
    },
    {
      id: "st-2",
      name: "Sharmin Akter",
      phone: "01819-782341",
      role: "Cake Decorator",
      shift: "Morning: 6:00 AM – 2:00 PM",
      todayTask: "Cream Cake Icing",
      presentToday: true,
      dailySalary: 800,
      weeklyAttendance: { sat: true, sun: true, mon: true, tue: true, wed: true, thu: true, fri: false },
      advancesLast7Days: [
        { id: "adv-3", date: fourDaysAgo, amount: 600, note: "Medicine & rickshaw fare" },
        { id: "adv-4", date: today, amount: 400, note: "Afternoon snack & advance" },
      ],
    },
    {
      id: "st-3",
      name: "Abdul Karim",
      phone: "01911-564822",
      role: "Oven Operator",
      shift: "Evening: 2:00 PM – 10:00 PM",
      todayTask: "Evening Toast Biscuit Baking",
      presentToday: true,
      dailySalary: 700,
      weeklyAttendance: { sat: true, sun: true, mon: true, tue: false, wed: true, thu: true, fri: false },
      advancesLast7Days: [
        { id: "adv-5", date: twoDaysAgo, amount: 700, note: "House rent partial" },
      ],
    },
    {
      id: "st-4",
      name: "Kamrul Hasan",
      phone: "01675-229014",
      role: "Helper & Delivery",
      shift: "Morning: 6:00 AM – 2:00 PM",
      todayTask: "Ruti Packaging & Delivery",
      presentToday: true,
      dailySalary: 550,
      weeklyAttendance: { sat: true, sun: true, mon: true, tue: true, wed: true, thu: true, fri: false },
      advancesLast7Days: [
        { id: "adv-6", date: fiveDaysAgo, amount: 300, note: "Daily kharcha" },
        { id: "adv-7", date: yesterday, amount: 250, note: "Tea & fuel tip" },
      ],
    },
    {
      id: "st-5",
      name: "Sohel Mia",
      phone: "01755-908134",
      role: "Oven Operator",
      shift: "Night: 10:00 PM – 6:00 AM",
      todayTask: "Overnight Milk Ruti Preparation",
      presentToday: false,
      dailySalary: 720,
      weeklyAttendance: { sat: true, sun: true, mon: false, tue: true, wed: true, thu: false, fri: false },
      advancesLast7Days: [
        { id: "adv-8", date: threeDaysAgo, amount: 500, note: "Emergency home send (bKash)" },
      ],
    },
  ];

  const shops = [
    {
      id: "shop-1",
      shopName: "Bismillah General Store",
      proprietorName: "Md. Hannan Mia",
      phone: "01711-223344",
      area: "Mirpur-10",
    },
    {
      id: "shop-2",
      shopName: "Mayer Doa Bakery & Tea Stall",
      proprietorName: "Karim Uddin",
      phone: "01915-334455",
      area: "Mohammadpur",
    },
    {
      id: "shop-3",
      shopName: "Bhai Bhai Store",
      proprietorName: "Rashedul Islam",
      phone: "01814-667788",
      area: "Dhanmondi",
    },
    {
      id: "shop-4",
      shopName: "Al-Madina Confectionery",
      proprietorName: "Sohel Rana",
      phone: "01730-991122",
      area: "Uttara Sector-7",
    },
  ];

  const sales = [
    {
      id: "ORD-1041",
      shopId: "shop-1",
      shopName: "Bismillah General Store",
      phone: "01711-223344",
      area: "Mirpur-10",
      items: [
        { productId: "prod-1", name: "Special Milk Ruti", qty: 30, price: 52 },
        { productId: "prod-4", name: "Toast Biscuit (Packet)", qty: 20, price: 95 },
      ],
      totalBill: 3460,
      paidAmount: 2000,
      dueAmount: 1460,
      date: today,
      paymentHistory: [
        { id: "pay-1041-1", date: today, amount: 2000, note: "Initial payment" },
      ],
    },
    {
      id: "ORD-1042",
      shopId: "shop-3",
      shopName: "Bhai Bhai Store",
      phone: "01814-667788",
      area: "Dhanmondi",
      items: [
        { productId: "prod-2", name: "Plain Pound Cake (500g)", qty: 4, price: 230 },
        { productId: "prod-3", name: "Chocolate Pastry", qty: 10, price: 82 },
      ],
      totalBill: 1740,
      paidAmount: 1740,
      dueAmount: 0,
      date: today,
      paymentHistory: [
        { id: "pay-1042-1", date: today, amount: 1740, note: "Full payment" },
      ],
    },
    {
      id: "ORD-1043",
      shopId: "shop-2",
      shopName: "Mayer Doa Bakery & Tea Stall",
      phone: "01915-334455",
      area: "Mohammadpur",
      items: [
        { productId: "prod-5", name: "Bun Ruti", qty: 60, price: 20 },
        { productId: "prod-1", name: "Special Milk Ruti", qty: 15, price: 52 },
      ],
      totalBill: 1980,
      paidAmount: 1200,
      dueAmount: 780,
      date: today,
      paymentHistory: [
        { id: "pay-1043-1", date: today, amount: 1200, note: "Initial payment" },
      ],
    },
    {
      id: "ORD-1039",
      shopId: "shop-4",
      shopName: "Al-Madina Confectionery",
      phone: "01730-991122",
      area: "Uttara Sector-7",
      items: [
        { productId: "prod-4", name: "Toast Biscuit (Packet)", qty: 25, price: 95 },
        { productId: "prod-2", name: "Plain Pound Cake (500g)", qty: 5, price: 230 },
      ],
      totalBill: 3525,
      paidAmount: 1525,
      dueAmount: 2000,
      date: yesterday,
      paymentHistory: [
        { id: "pay-1039-1", date: yesterday, amount: 1525, note: "Initial payment" },
      ],
    },
    {
      id: "ORD-1038",
      shopId: "shop-1",
      shopName: "Bismillah General Store",
      phone: "01711-223344",
      area: "Mirpur-10",
      items: [
        { productId: "prod-3", name: "Chocolate Pastry", qty: 10, price: 82 },
        { productId: "prod-1", name: "Special Milk Ruti", qty: 10, price: 52 },
      ],
      totalBill: 1340,
      paidAmount: 1340,
      dueAmount: 0,
      date: twoDaysAgo,
      paymentHistory: [
        { id: "pay-1038-1", date: twoDaysAgo, amount: 1340, note: "Full payment" },
      ],
    },
  ];

  const wastageLogs = [
    {
      id: "wl-1",
      productId: "prod-1",
      productName: "Special Milk Ruti",
      quantity: 4,
      unit: "pcs",
      lossValue: 240,
      date: yesterday,
      reason: "End-of-day unsold / expired",
    },
  ];

  const doughRecipes = [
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
    {
      id: "dr-2",
      name: "বিস্কুট খামির (Biscuit Khamir)",
      category: "Biscuits",
      ingredients: [
        { materialId: "rm-1", quantity: 40 },
        { materialId: "rm-2", quantity: 15 },
        { materialId: "rm-5", quantity: 8 },
        { materialId: "rm-4", quantity: 0.5 },
      ],
    },
    {
      id: "dr-3",
      name: "টোস্ট খামির (Toast Khamir)",
      category: "Toast",
      ingredients: [
        { materialId: "rm-1", quantity: 50 },
        { materialId: "rm-2", quantity: 12 },
        { materialId: "rm-3", quantity: 4 },
        { materialId: "rm-4", quantity: 1.5 },
      ],
    },
  ];

  const dailyDoughLogs = [
    {
      id: "dl-1",
      date: today,
      entries: [
        {
          recipeId: "dr-1",
          recipeName: "রুটি খামির (Ruti Khamir)",
          batchCount: 1,
        },
      ],
      totalMaterialsUsed: [
        { materialId: "rm-1", name: "Moyda (Flour)", unit: "kg", totalQty: 45, totalCost: 3060 },
        { materialId: "rm-2", name: "Chini (Sugar)", unit: "kg", totalQty: 10, totalCost: 1300 },
        { materialId: "rm-3", name: "Soybean Oil", unit: "L", totalQty: 3, totalCost: 525 },
        { materialId: "rm-4", name: "Yeast & Baking Powder", unit: "kg", totalQty: 1, totalCost: 520 },
      ],
      totalBatchCount: 1,
      grandTotalCost: 5405,
    },
  ];

  const dailyExpenses = [
    {
      id: "exp-1",
      category: "Gas & Electricity",
      amount: 1450,
      date: today,
      note: "Oven gas cylinder refill",
    },
    {
      id: "exp-2",
      category: "Staff Nasta & Tea",
      amount: 320,
      date: today,
      note: "Morning & afternoon tea/nasta",
    },
    {
      id: "exp-3",
      category: "Delivery Fuel / Van",
      amount: 450,
      date: yesterday,
      note: "Wholesale delivery van petrol",
    },
  ];

  return {
    rawMaterials,
    materialLogs,
    products,
    productionLogs,
    wastageLogs,
    doughRecipes,
    dailyDoughLogs,
    staff,
    shops,
    sales,
    dailyExpenses,
  };
}
