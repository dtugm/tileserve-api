require("dotenv").config();

module.exports = {
  port: process.env.PORT || 3000,
  tilesDir: process.env.TILES_DIR || "./data/mbtiles",
  maxFileSize: (process.env.MAX_FILE_SIZE || 500) * 1024 * 1024,
  nodeEnv: process.env.NODE_ENV || "development",

  // AWS S3
  aws: {
    region: process.env.AWS_REGION || "ap-southeast-1",
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    s3Bucket: process.env.AWS_S3_BUCKET,
    s3Folder: process.env.S3_FOLDER || "mbtiles",
  },

  // Storage strategy: 'local', 's3', 'both'
  storageStrategy: process.env.STORAGE_STRATEGY || "both",
};
