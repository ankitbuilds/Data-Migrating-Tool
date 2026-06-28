const mongoose = require("mongoose");

const CredentialsSchema = new mongoose.Schema({
  label: { type: String, default: "My Migration" },
  bigcommerce: {
    storeHash:   { type: String, required: true },
    clientId:    { type: String, required: true },
    accessToken: { type: String, required: true }, // encrypted
  },
  shopify: {
    storeName:   { type: String, required: true },
    accessToken: { type: String, required: true }, // encrypted
  },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Credentials", CredentialsSchema);