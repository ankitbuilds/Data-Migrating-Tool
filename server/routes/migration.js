const router = require("express").Router();
const {
  startMigration,
  streamLogs,
  getMigrationHistory
} = require("../controllers/migrationController");

router.post("/start",     startMigration);
router.get("/stream/:id", streamLogs);
router.get("/history",    getMigrationHistory);


// Temporary debug route — remove after fixing
router.get("/debug/products", async (req, res) => {
  try {
    const { bcStoreHash, bcClientId, bcToken } = req.query;
    const products = await BC.getProducts(bcStoreHash, bcClientId, bcToken);

    // Return first product raw + transformed
    const first = products[0];
    const { toShopifyProduct } = require("../services/transformer");

    res.json({
      total:       products.length,
      raw_first:   first,
      transformed: toShopifyProduct(first)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;