const fs = require("fs");
const path = require("path");
const config = require("../utils/config");
const s3Service = require("./s3.service");

class TilesService {
  constructor() {
    this.tilesDir = config.tilesDir;
    this.storageStrategy = config.storageStrategy;
    this.ensureTilesDir();
  }

  ensureTilesDir() {
    if (!fs.existsSync(this.tilesDir)) {
      fs.mkdirSync(this.tilesDir, { recursive: true });
    }
  }

  // Get all tiles (dari local dan/atau S3)
  async getAllTiles() {
    try {
      let tiles = [];

      // Get dari local
      if (this.storageStrategy === "local" || this.storageStrategy === "both") {
        const localTiles = this.getLocalTiles();
        tiles = [
          ...tiles,
          ...localTiles.map((t) => ({ ...t, storage: "local" })),
        ];
      }

      // Get dari S3
      if (this.storageStrategy === "s3" || this.storageStrategy === "both") {
        const s3Tiles = await s3Service.listFiles();
        tiles = [
          ...tiles,
          ...s3Tiles.map((t) => ({
            ...t,
            id: t.filename.replace(".mbtiles", ""),
            storage: "s3",
          })),
        ];
      }

      // Remove duplicates (prefer local if both exist)
      const uniqueTiles = tiles.reduce((acc, tile) => {
        const existing = acc.find((t) => t.id === tile.id);
        if (!existing) {
          acc.push(tile);
        } else if (tile.storage === "local") {
          // Replace S3 with local
          const index = acc.findIndex((t) => t.id === tile.id);
          acc[index] = tile;
        }
        return acc;
      }, []);

      return uniqueTiles;
    } catch (error) {
      throw new Error(`Failed to get tiles: ${error.message}`);
    }
  }

  // Get local tiles only
  getLocalTiles() {
    const files = fs.readdirSync(this.tilesDir);
    return files
      .filter((file) => file.endsWith(".mbtiles"))
      .map((file) => {
        const filePath = path.join(this.tilesDir, file);
        const stats = fs.statSync(filePath);

        return {
          id: file.replace(".mbtiles", ""),
          filename: file,
          size: stats.size,
          sizeFormatted: this.formatBytes(stats.size),
          createdAt: stats.birthtime,
          modifiedAt: stats.mtime,
        };
      });
  }

  // Get single tile
  async getTileById(id) {
    const tiles = await this.getAllTiles();
    const tile = tiles.find((t) => t.id === id);

    if (!tile) {
      throw new Error("Tile not found");
    }

    return tile;
  }

  // Save tile (setelah upload)
  async saveTile(file) {
    const results = {
      local: null,
      s3: null,
    };

    try {
      // Save to local
      if (this.storageStrategy === "local" || this.storageStrategy === "both") {
        results.local = {
          success: true,
          path: file.path,
          size: file.size,
        };
      }

      // Upload to S3
      if (this.storageStrategy === "s3" || this.storageStrategy === "both") {
        console.log(`Uploading ${file.filename} to S3...`);
        results.s3 = await s3Service.uploadFile(file.path, file.filename);
        console.log("S3 upload completed");

        // Jika strategy pure S3, hapus local file setelah upload
        if (this.storageStrategy === "s3") {
          fs.unlinkSync(file.path);
          console.log("Local temp file deleted");
        }
      }

      return results;
    } catch (error) {
      // Rollback jika ada error
      if (results.local && this.storageStrategy === "both") {
        try {
          fs.unlinkSync(file.path);
        } catch (e) {
          console.error("Failed to cleanup local file:", e);
        }
      }
      throw error;
    }
  }

  // Delete tile
  async deleteTile(id) {
    const filename = `${id}.mbtiles`;
    let deleted = false;

    // Delete from local
    if (this.storageStrategy === "local" || this.storageStrategy === "both") {
      const filePath = path.join(this.tilesDir, filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        deleted = true;
        console.log("Deleted from local storage");
      }
    }

    // Delete from S3
    if (this.storageStrategy === "s3" || this.storageStrategy === "both") {
      try {
        await s3Service.deleteFile(filename);
        deleted = true;
        console.log("Deleted from S3");
      } catch (error) {
        console.error("Failed to delete from S3:", error.message);
      }
    }

    if (!deleted) {
      throw new Error("Tile not found");
    }

    return { message: "Tile deleted successfully", id };
  }

  // Download tile dari S3 ke local
  async downloadFromS3(id) {
    const filename = `${id}.mbtiles`;
    const destPath = path.join(this.tilesDir, filename);

    if (fs.existsSync(destPath)) {
      return { message: "File already exists locally", path: destPath };
    }

    const result = await s3Service.downloadFile(filename, destPath);
    return { message: "File downloaded from S3", ...result };
  }

  // Helper: Format bytes
  formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  }
}

module.exports = new TilesService();
