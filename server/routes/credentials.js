const router = require("express").Router();
const {
  saveCredentials,
  testConnection,
  getCredentials,
  deleteCredentials
} = require("../controllers/credentialsController");

router.post("/save", saveCredentials);
router.post("/test", testConnection);
router.get("/", getCredentials);
router.delete("/:id", deleteCredentials);

module.exports = router;