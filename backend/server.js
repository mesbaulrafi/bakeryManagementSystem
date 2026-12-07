import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import reportRoutes from "./routes/reportRoutes.js";
import salesRoutes from "./routes/salesRoutes.js";
import stockRoutes from "./routes/stockRoutes.js";
import doughRoutes from "./routes/doughRoutes.js";
import manpowerRoutes from "./routes/manpowerRoutes.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Core middleware
app.use(cors());
app.use(express.json({ limit: "2mb" }));

// Modular API routes
app.use("/api", reportRoutes);
app.use("/api", salesRoutes);
app.use("/api/stock", stockRoutes);
app.use("/api/dough", doughRoutes);
app.use("/api/manpower", manpowerRoutes);

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Bakery Management Backend running on http://localhost:${PORT}`);
});
