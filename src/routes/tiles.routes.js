const express = require("express");
const router = express.Router();
const tilesController = require("../controllers/tiles.controller");
const upload = require("../middlewares/upload.middleware");

// GET all tiles
router.get("/", tilesController.getAllTiles.bind(tilesController));

// GET single tile
router.get("/:id", tilesController.getTileById.bind(tilesController));

// POST upload tile
router.post(
  "/upload",
  upload.single("file"),
  tilesController.uploadTile.bind(tilesController)
);

// DELETE tile
router.delete("/:id", tilesController.deleteTile.bind(tilesController));

// POST download tile dari S3 ke local
router.post(
  "/:id/download",
  tilesController.downloadTile.bind(tilesController)
);

module.exports = router;
