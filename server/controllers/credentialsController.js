const Credentials = require("../models/Credentials");
const BC          = require("../services/bigcommerce");
const Shopify     = require("../services/shopify");
const CryptoJS    = require("crypto-js");

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY;

// Encrypt sensitive tokens before saving to MongoDB
const encrypt = (text) => CryptoJS.AES.encrypt(text, ENCRYPTION_KEY).toString();
const decrypt = (text) => CryptoJS.AES.decrypt(text, ENCRYPTION_KEY).toString(CryptoJS.enc.Utf8);

// POST /api/credentials/save
exports.saveCredentials = async (req, res) => {
  try {
    const {
      label,
      bcStoreHash,
      bcClientId,
      bcToken,
      shopifyStore,
      shopifyToken
    } = req.body;

    // Validate all fields present
    if (!bcStoreHash || !bcClientId || !bcToken || !shopifyStore || !shopifyToken) {
      return res.status(400).json({ error: "All credential fields are required." });
    }

    const creds = await Credentials.create({
      label: label || "My Migration",
      bigcommerce: {
        storeHash:   bcStoreHash,
        clientId:    bcClientId,
        accessToken: encrypt(bcToken),      // encrypted
      },
      shopify: {
        storeName:   shopifyStore,
        accessToken: encrypt(shopifyToken), // encrypted
      }
    });

    res.status(201).json({
      _id:     creds._id,
      label:   creds.label,
      message: "Credentials saved successfully."
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /api/credentials/test
exports.testConnection = async (req, res) => {
  try {
    const {
      bcStoreHash, bcClientId,
      bcToken, shopifyStore, shopifyToken
    } = req.body;

    // Validate fields
    if (!bcStoreHash || !bcClientId || !bcToken) {
      return res.status(400).json({
        success: false,
        error: "BigCommerce Store Hash, Client ID and Access Token are all required."
      });
    }
    if (!shopifyStore || !shopifyToken) {
      return res.status(400).json({
        success: false,
        error: "Shopify Store Name and Access Token are required."
      });
    }
// Test BigCommerce
let bcStore = null;
try {
  bcStore = await BC.testConnection(bcStoreHash, bcClientId, bcToken);
} catch (err) {
  console.error("BC Error:", err.message);
  return res.status(400).json({
    success:  false,
    platform: "bigcommerce",
    error:    `BigCommerce connection failed: ${err.message}`
  });
}

// Test Shopify
let shopifyShop = null;
try {
  shopifyShop = await Shopify.testConnection(shopifyStore, shopifyToken);
} catch (err) {
  console.error("Shopify Error:", err.message);
  return res.status(400).json({
    success:  false,
    platform: "shopify",
    error:    `Shopify connection failed: ${err.message}`
  });
}

res.json({
  success: true,
  bigcommerce: {
    name:   bcStore.name,
    domain: bcStore.domain,
    plan:   bcStore.plan_name
  },
  shopify: {
    name:   shopifyShop.name,
    domain: shopifyShop.domain,
    plan:   shopifyShop.plan_name
  }
});

  } catch (err) {
    console.error("Test connection error:", err);
    res.status(500).json({ success: false, error: err.message });
  }
};

// GET /api/credentials
exports.getCredentials = async (req, res) => {
  try {
    // Never return tokens — return safe fields only
    const creds = await Credentials.find()
      .select("label bigcommerce.storeHash shopify.storeName createdAt")
      .sort({ createdAt: -1 });

    res.json(creds);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE /api/credentials/:id
exports.deleteCredentials = async (req, res) => {
  try {
    await Credentials.findByIdAndDelete(req.params.id);
    res.json({ message: "Credentials deleted successfully." });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Helper — used internally by migrationController to decrypt tokens
exports.decryptCredentials = async (credentialsId) => {
  const creds = await Credentials.findById(credentialsId);
  if (!creds) throw new Error("Credentials not found");
  return {
    bigcommerce: {
      storeHash:   creds.bigcommerce.storeHash,
      clientId:    creds.bigcommerce.clientId,
      accessToken: decrypt(creds.bigcommerce.accessToken),
    },
    shopify: {
      storeName:   creds.shopify.storeName,
      accessToken: decrypt(creds.shopify.accessToken),
    }
  };
};