require("dotenv").config();
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const importRoutes = require("./routes/importRoutes");

// Ensure dynamic folders exist
const dirs = ["uploads", "outputs"];
dirs.forEach((dir) => {
  const dirPath = path.join(__dirname, dir);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
});

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend requests
app.use(cors({
  origin: "*", // Adjust for specific origins in production
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

// Setup JSON body parsing limits (increase limit in case of large batches)
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// Test connection endpoint
app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "healthy", timestamp: new Date().toISOString() });
});

// Import endpoints
app.use("/api/import", importRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error("Unhandled Server Error:", err);
  res.status(500).json({ error: "An unexpected error occurred on the server." });
});

app.listen(PORT, () => {
  console.log(`===================================================`);
  console.log(`GrowEasy CSV Importer Backend running on port ${PORT}`);
  console.log(`API URL: http://localhost:${PORT}`);
  console.log(`===================================================`);
});
