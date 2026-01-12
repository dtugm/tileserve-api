const tilesService = require("../services/tiles.service");

class TilesController {
  // GET /api/tiles - List all tiles
  async getAllTiles(req, res, next) {
    try {
      const tiles = await tilesService.getAllTiles();

      res.json({
        success: true,
        count: tiles.length,
        storageStrategy: tilesService.storageStrategy,
        data: tiles,
      });
    } catch (error) {
      next(error);
    }
  }

  // GET /api/tiles/:id - Get single tile
  async getTileById(req, res, next) {
    try {
      const { id } = req.params;
      const tile = await tilesService.getTileById(id);

      res.json({
        success: true,
        data: tile,
      });
    } catch (error) {
      next(error);
    }
  }

  // POST /api/tiles/upload - Upload new tile
  async uploadTile(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: "No file uploaded",
        });
      }

      // Save to storage (local/S3/both)
      const saveResults = await tilesService.saveTile(req.file);

      const response = {
        success: true,
        message: "Tile uploaded successfully",
        data: {
          id: req.file.filename.replace(".mbtiles", ""),
          filename: req.file.filename,
          size: req.file.size,
          sizeFormatted: tilesService.formatBytes(req.file.size),
          storage: saveResults,
        },
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

  // DELETE /api/tiles/:id - Delete tile
  async deleteTile(req, res, next) {
    try {
      const { id } = req.params;
      const result = await tilesService.deleteTile(id);

      res.json({
        success: true,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  }

  // POST /api/tiles/:id/download - Download dari S3 ke local
  async downloadTile(req, res, next) {
    try {
      const { id } = req.params;
      const result = await tilesService.downloadFromS3(id);

      res.json({
        success: true,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new TilesController();
