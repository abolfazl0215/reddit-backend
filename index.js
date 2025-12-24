// ============================================
// REDDIT AUTOMATION BACKEND - COMPLETE SERVER
// Stack: Node.js + Express + MongoDB + Claude AI
// ============================================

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
// MIDDLEWARE
// ============================================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============================================
// MONGODB SCHEMAS
// ============================================

// ============================================
// AI INTEGRATION - CLAUDE API
// ============================================

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || "";

// ============================================
// API ENDPOINTS
// ============================================
app.use("/api", getClientData);
app.use("/api", createPersona);
app.use("/api", settings);

// ============================================
// PERSONAS
// ============================================
app.use("/api", toggleStatusPersona);
app.use("/api", deletePersonas);

// ============================================
// CALENDAR
// ============================================
app.use("/api", generateCalendar);

app.use((req, res) => {
  res.status(404).json({ error: "Endpoint not found" });
});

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

    // await createDefaultData();

    app.listen(PORT, () => {
      console.log(`\n🚀 Server running on port ${PORT}`);
      console.log(`📡 API Base URL: http://localhost:${PORT}/api`);
      console.log(
        `🤖 AI Status: ${
          ANTHROPIC_API_KEY ? "Configured ✅" : "Not configured ⚠️"
        }`,
      );
      console.log("\n📋 Available Endpoints:");
      console.log("\n✨ Server ready to accept requests!\n");
    });
  })
  .catch((err) => {
    console.error("❌ MongoDB Connection Error:", err.message);
    console.error("\n💡 Make sure MongoDB is running:");
    console.error("   - Local: mongod");
    console.error("   - Or update MONGODB_URI in .env file\n");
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
