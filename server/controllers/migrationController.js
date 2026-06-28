const Migration    = require("../models/Migration");
const Credentials  = require("../models/Credentials");
const BC           = require("../services/bigcommerce");
const Shopify      = require("../services/shopify");
const {
  toShopifyProduct,
  toShopifyCustomer,
  toShopifyCollection,
  toShopifyOrder
} = require("../services/transformer");
const { decryptCredentials } = require("./credentialsController");

// SSE clients map: migrationId → res
const sseClients = new Map();

// ── SSE stream endpoint ───────────────────────────────────────
exports.streamLogs = (req, res) => {
  res.setHeader("Content-Type",  "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection",    "keep-alive");
  res.flushHeaders();

  const id = req.params.id;
  sseClients.set(id, res);
  console.log(`SSE client connected for migration: ${id}`);

  req.on("close", () => {
    sseClients.delete(id);
    console.log(`SSE client disconnected: ${id}`);
  });
};

// ── Emit to SSE client ────────────────────────────────────────
const emit = (migrationId, data) => {
  const client = sseClients.get(String(migrationId));
  if (client) {
    client.write(`data: ${JSON.stringify(data)}\n\n`);
  }
};

// ── Save log to MongoDB + emit to frontend ────────────────────
const log = async (migrationId, message, type = "info") => {
  try {
    // Push a proper object — not a string
    await Migration.findByIdAndUpdate(
      migrationId,
      {
        $push: {
          logs: {
            message: String(message),  // ensure string
            type:    type,
            time:    new Date()
          }
        }
      },
      { new: true }
    );
  } catch (err) {
    // Don't crash migration if log save fails
    console.error("Log save error:", err.message);
  }

  // Always emit to SSE regardless of DB save
  emit(migrationId, { message: String(message), type });
};

// ── Start migration ───────────────────────────────────────────
exports.startMigration = async (req, res) => {
  try {
    const { credentialsId, selected } = req.body;

    if (!credentialsId) {
      return res.status(400).json({ error: "credentialsId is required" });
    }

    const migration = await Migration.create({
      credentialsId,
      selected,
      status:    "running",
      startedAt: new Date()
    });

    // Respond immediately so frontend gets migrationId
    res.json({ migrationId: migration._id });

    // Decrypt credentials and run in background
    try {
      const decryptedCreds = await decryptCredentials(credentialsId);
      runMigration(migration._id, decryptedCreds, selected);
    } catch (err) {
      await Migration.findByIdAndUpdate(migration._id, { status: "failed" });
      emit(migration._id, {
        message: `❌ Failed to load credentials: ${err.message}`,
        type: "error"
      });
    }

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ── Core migration runner ─────────────────────────────────────
const runMigration = async (migrationId, creds, selected) => {
  const { bigcommerce: bc, shopify: sh } = creds;

  try {

    // ── Collections ─────────────────────────────────────────
    if (selected?.collections) {
      await log(migrationId, "Fetching categories from BigCommerce...", "info");
      const cats = await BC.getCategories(bc.storeHash, bc.clientId, bc.accessToken);
      await log(migrationId, `Found ${cats.length} categories`, "info");

      await Migration.findByIdAndUpdate(migrationId, {
        "progress.collections.total": cats.length
      });

      for (let i = 0; i < cats.length; i++) {
        try {
          await Shopify.createCollection(sh.storeName, sh.accessToken,
            toShopifyCollection(cats[i]));
          await Migration.findByIdAndUpdate(migrationId, {
            "progress.collections.done": i + 1
          });
          await log(migrationId, `✅ Collection: ${cats[i].name}`, "success");
        } catch (err) {
          await log(migrationId, `⚠️ Collection failed (${cats[i].name}): ${err.message}`, "error");
        }
      }
    }

    // ── Products ─────────────────────────────────────────────
    if (selected?.products) {
      await log(migrationId, "Fetching products from BigCommerce...", "info");
      const products = await BC.getProducts(bc.storeHash, bc.clientId, bc.accessToken);
      await log(migrationId, `Found ${products.length} products`, "info");

      await Migration.findByIdAndUpdate(migrationId, {
        "progress.products.total": products.length
      });

      for (let i = 0; i < products.length; i++) {
        try {
          await Shopify.createProduct(sh.storeName, sh.accessToken,
            toShopifyProduct(products[i]));
          await Migration.findByIdAndUpdate(migrationId, {
            "progress.products.done": i + 1
          });
          await log(migrationId, `✅ Product: ${products[i].name}`, "success");
        } catch (err) {
          await log(migrationId,
            `⚠️ Product failed (${products[i].name}): ${err.message}`, "error");
        }
      }

      // In runMigration — products section
for (let i = 0; i < products.length; i++) {
  try {
    const transformed = toShopifyProduct(products[i]);

    // Log what we are sending — helps debug 422
    console.log(`Sending product ${i + 1}:`,
      JSON.stringify(transformed, null, 2));

    await Shopify.createProduct(sh.storeName, sh.accessToken, transformed);
    await Migration.findByIdAndUpdate(migrationId, {
      "progress.products.done": i + 1
    });
    await log(migrationId, `✅ Product: ${products[i].name}`, "success");

  } catch (err) {
    // Log full error detail
    console.error(`Product failed (${products[i].name}):`, err.message);
    await log(migrationId,
      `⚠️ Product failed (${products[i].name}): ${err.message}`, "error");
    // Continue to next product — don't stop migration
  }
}
    }

    // ── Customers ────────────────────────────────────────────
    if (selected?.customers) {
      await log(migrationId, "Fetching customers from BigCommerce...", "info");
      const customers = await BC.getCustomers(bc.storeHash, bc.clientId, bc.accessToken);
      await log(migrationId, `Found ${customers.length} customers`, "info");

      await Migration.findByIdAndUpdate(migrationId, {
        "progress.customers.total": customers.length
      });

      for (let i = 0; i < customers.length; i++) {
        try {
          await Shopify.createCustomer(sh.storeName, sh.accessToken,
            toShopifyCustomer(customers[i]));
          await Migration.findByIdAndUpdate(migrationId, {
            "progress.customers.done": i + 1
          });
          await log(migrationId, `✅ Customer: ${customers[i].email}`, "success");
        } catch (err) {
          await log(migrationId,
            `⚠️ Customer failed (${customers[i].email}): ${err.message}`, "error");
        }
      }
    }

    // ── Orders ───────────────────────────────────────────────
    if (selected?.orders) {
      await log(migrationId, "Fetching orders from BigCommerce...", "info");
      const orders = await BC.getOrders(bc.storeHash, bc.clientId, bc.accessToken);
      await log(migrationId, `Found ${orders.length} orders`, "info");

      await Migration.findByIdAndUpdate(migrationId, {
        "progress.orders.total": orders.length
      });

      for (let i = 0; i < orders.length; i++) {
        try {
          await Shopify.createOrder(sh.storeName, sh.accessToken,
            toShopifyOrder(orders[i]));
          await Migration.findByIdAndUpdate(migrationId, {
            "progress.orders.done": i + 1
          });
          await log(migrationId, `✅ Order: #${orders[i].id}`, "success");
        } catch (err) {
          await log(migrationId,
            `⚠️ Order failed (#${orders[i].id}): ${err.message}`, "error");
        }
      }
    }

    // ── Done ─────────────────────────────────────────────────
    await Migration.findByIdAndUpdate(migrationId, {
      status:      "completed",
      completedAt: new Date()
    });
    await log(migrationId, "🎉 Migration completed successfully!", "success");

  } catch (err) {
    console.error("Migration runner error:", err);
    await Migration.findByIdAndUpdate(migrationId, { status: "failed" });
    await log(migrationId, `❌ Migration failed: ${err.message}`, "error");
  }
};

// ── Get migration history ─────────────────────────────────────
exports.getMigrationHistory = async (req, res) => {
  try {
    const migrations = await Migration
      .find()
      .sort({ createdAt: -1 })
      .limit(20)
      .populate("credentialsId", "label");
    res.json(migrations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};