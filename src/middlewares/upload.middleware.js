const multer = require("multer");
const path = require("path");
const config = require("../utils/config");

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, config.tilesDir);
  },
  filename: (req, file, cb) => {
    // Sanitize filename
    const sanitized = file.originalname
      .toLowerCase()
      .replace(/[^a-z0-9.-]/g, "_");
    cb(null, sanitized);
  },
});

// File filter
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (ext !== ".mbtiles") {
    return cb(new Error("Only .mbtiles files are allowed"), false);
  }

  cb(null, true);
};

// Configure multer
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: config.maxFileSize,
  },
});

module.exports = upload;
