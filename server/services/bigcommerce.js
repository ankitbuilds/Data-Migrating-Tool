const axios = require("axios");

const bcClient = (storeHash, clientId, token) => {
  console.log("BC API Base URL:",
    `https://api.bigcommerce.com/stores/${storeHash}`);

  return axios.create({
    baseURL: `https://api.bigcommerce.com/stores/${storeHash}`,
    headers: {
      "X-Auth-Token":   token,
      "X-Auth-Client":  clientId,
      "Content-Type":   "application/json",
      "Accept":         "application/json"
    }
  });
};

// ── Smart fetchAll — handles ? vs & automatically ─────────────
const fetchAll = async (client, endpoint) => {
  let page    = 1;
  let allData = [];

  while (true) {
    // Check if endpoint already has query params
    const separator = endpoint.includes("?") ? "&" : "?";
    const url = `${endpoint}${separator}limit=250&page=${page}`;

    console.log(`Fetching: ${url}`);

    const res  = await client.get(url);
    const data = res.data?.data || res.data;

    if (!data || !Array.isArray(data) || data.length === 0) break;

    allData = [...allData, ...data];

    // Stop if we got less than 250 — means last page
    if (data.length < 250) break;

    page++;
  }

  return allData;
};

module.exports = {

  async getProducts(storeHash, clientId, token) {
    const client = bcClient(storeHash, clientId, token);
    // include is part of base endpoint — fetchAll adds limit & page with &
    return fetchAll(client, "/v3/catalog/products?include=images,variants");
  },

  async getCustomers(storeHash, clientId, token) {
    const client = bcClient(storeHash, clientId, token);
    return fetchAll(client, "/v2/customers");
  },

  async getOrders(storeHash, clientId, token) {
    const client = bcClient(storeHash, clientId, token);
    return fetchAll(client, "/v2/orders");
  },

  async getCategories(storeHash, clientId, token) {
    const client = bcClient(storeHash, clientId, token);
    return fetchAll(client, "/v3/catalog/categories");
  },

  async testConnection(storeHash, clientId, token) {
    const client = bcClient(storeHash, clientId, token);
    try {
      const res = await client.get("/v3/catalog/summary");
      return {
        name:      "BigCommerce Store",
        domain:    `${storeHash}.mybigcommerce.com`,
        plan_name: "Connected",
        summary:   res.data.data
      };
    } catch (err) {
      console.error("BC test error:", err.response?.data || err.message);
      if (err.response?.status === 403) {
        throw new Error(
          "403 Forbidden — Check API scopes. " +
          "Products Read-Only is required."
        );
      }
      if (err.response?.status === 401) {
        throw new Error(
          "401 Unauthorized — Access Token or Client ID is incorrect."
        );
      }
      throw new Error(
        err.response?.data?.title || err.message
      );
    }
  }
};