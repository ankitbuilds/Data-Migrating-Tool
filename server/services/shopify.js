const axios = require("axios");

const delay = (ms) => new Promise(r => setTimeout(r, ms));

const shopifyClient = (storeName, token) => {
  return axios.create({
    baseURL: `https://${storeName}/admin/api/2024-01`,
    headers: {
      "X-Shopify-Access-Token": token,
      "Content-Type": "application/json"
    }
  });
};

module.exports = {
  async createProduct(storeName, token, product) {
  const client = shopifyClient(storeName, token);
  await delay(500);
  try {
    const res = await client.post("/products.json", { product });
    return res.data.product;
  } catch (err) {
    // Log exact Shopify error
    console.error("Shopify createProduct error:",
      JSON.stringify(err.response?.data, null, 2));
    throw new Error(
      JSON.stringify(err.response?.data?.errors || err.message)
    );
  }
},
  async createCustomer(storeName, token, customer) {
    const client = shopifyClient(storeName, token);
    await delay(500);
    const res = await client.post("/customers.json", { customer });
    return res.data.customer;
  },
  async createOrder(storeName, token, order) {
    const client = shopifyClient(storeName, token);
    await delay(500);
    const res = await client.post("/orders.json", { order });
    return res.data.order;
  },
  async createCollection(storeName, token, collection) {
    const client = shopifyClient(storeName, token);
    await delay(500);
    const res = await client.post("/custom_collections.json", { custom_collection: collection });
    return res.data.custom_collection;
  },
  async testConnection(storeName, token) {
    const client = shopifyClient(storeName, token);
    const res = await client.get("/shop.json");
    return res.data.shop;
  }
};