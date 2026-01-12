// Global error handler
const errorHandler = (err, req, res, next) => {
  console.error("Error:", err);

  // Multer errors
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        error: "File too large",
        maxSize: `${config.maxFileSize / (1024 * 1024)} MB`,
      });
    }
  }

  // Custom errors
  if (err.message === "Tile not found") {
    return res.status(404).json({
      success: false,
      error: err.message,
    });
  }

  // Default error
  res.status(500).json({
    success: false,
    error: err.message || "Internal server error",
  });
};

module.exports = errorHandler;
