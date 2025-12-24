const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const getClientData = require("./routes/getClientData");
const createPersona = require("./routes/createPersona");
const settings = require("./routes/settings");
const toggleStatusPersona = require("./routes/toggleStatusPersona");
const deletePersonas = require("./routes/deletePersonas");
const generateCalendar = require("./routes/generateCalendar");
require("dotenv").config();

const app = express();

// ============================================
// MIDDLEWARE - ترتیب مهم است!
// ============================================

// 1. CORS را اول فعال کنید
app.use(
  cors({
    origin: "*",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// 2. برای اطمینان بیشتر
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS",
  );
  res.header(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization",
  );
  res.header("Access-Control-Allow-Credentials", "true");

  if (req.method === "OPTIONS") {
    return res.sendStatus(200);
  }
  next();
});

// 3. Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============================================
// API ENDPOINTS - قبل از root route
// ============================================
app.use("/api", getClientData);
app.use("/api", createPersona);
app.use("/api", settings);
app.use("/api", toggleStatusPersona);
app.use("/api", deletePersonas);
app.use("/api", generateCalendar);

// ============================================
// ROOT ROUTE - در آخر
// ============================================
app.get("/", (req, res) => {
  // فقط GET و فقط برای "/"
  res.json({
    message: "Reddit Mastermind API",
    status: "running",
    endpoints: [
      "GET /api/getClientData",
      "POST /api/createPersona",
      "POST /api/settings",
      "POST /api/toggleStatusPersona/:id",
      "DELETE /api/personas/:id",
      "POST /api/calendar/generate",
    ],
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error("Server Error:", err);
  res
    .status(500)
    .json({ error: "Internal server error", message: err.message });
});

// ============================================
// DATABASE & SERVER
// ============================================

const MONGODB_URI = process.env.MONGODB_URI;
const PORT = process.env.PORT || 5000;

mongoose
  .connect(MONGODB_URI)
  .then(async () => {
    console.log("✅ MongoDB Connected");
    console.log(`📊 Database: ${mongoose.connection.name}`);

    app.listen(PORT, () => {
      console.log(`\n🚀 Server running on port ${PORT}`);
      console.log(`📡 API Base URL: http://localhost:${PORT}/api`);
      console.log("\n✨ Server ready to accept requests!\n");
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB Connection Error:", err.message);
    process.exit(1);
  });

// Graceful shutdown
process.on("SIGTERM", async () => {
  console.log("SIGTERM signal received: closing HTTP server");
  await mongoose.connection.close();
  process.exit(0);
});

process.on("SIGINT", async () => {
  console.log("\nSIGINT signal received: closing HTTP server");
  await mongoose.connection.close();
  process.exit(0);
});

process.on("unhandledRejection", (err) => {
  console.error("Unhandled Rejection:", err);
});
