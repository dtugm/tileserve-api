const express = require("express");
const cors = require("cors");
const config = require("./utils/config");
const tilesRoutes = require("./routes/tiles.routes");
const errorHandler = require("./middlewares/error.middleware");

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Logging middleware (development)
if (config.nodeEnv === "development") {
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
    next();
  });
}

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    tilesDir: config.tilesDir,
  });
});

// Routes
app.use("/api/tiles", tilesRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "Route not found",
  });
});

// Error handler (harus paling akhir)
app.use(errorHandler);

// Start server
app.listen(config.port, () => {
  console.log(`🚀 Server running on port ${config.port}`);
  console.log(`📁 Tiles directory: ${config.tilesDir}`);
  console.log(`🌍 Environment: ${config.nodeEnv}`);
});

module.exports = app;
