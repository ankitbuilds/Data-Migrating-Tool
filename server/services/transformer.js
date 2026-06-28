module.exports = {

  toShopifyProduct(bc) {
    // Safe variants
    const variants = bc.variants && bc.variants.length > 0
      ? bc.variants.map(v => ({
          price:                String(v.price || bc.price || "0.00"),
          sku:                  v.sku || "",
          inventory_quantity:   Number(v.inventory_level) || 0,
          inventory_management: "shopify",
          weight:               Number(v.weight || bc.weight) || 0,
          weight_unit:          "lb",
          option1:              v.option_values?.[0]?.label || "Default Title",
          taxable:              true,
          requires_shipping:    true
        }))
      : [{
          // Shopify requires at least one variant
          price:                String(bc.price || "0.00"),
          sku:                  bc.sku || "",
          inventory_quantity:   Number(bc.inventory_level) || 0,
          inventory_management: "shopify",
          weight:               Number(bc.weight) || 0,
          weight_unit:          "lb",
          option1:              "Default Title",
          taxable:              true,
          requires_shipping:    true
        }];

    // Safe images — must be valid URLs
    const images = (bc.images || [])
      .filter(img => img.url_standard && img.url_standard.startsWith("http"))
      .map(img => ({
        src: img.url_standard,
        alt: String(img.description || bc.name || "").substring(0, 255)
      }));

    return {
      title:        String(bc.name || "Untitled Product"),
      body_html:    String(bc.description || ""),
      vendor:       String(bc.brand_name  || ""),
      product_type: String(bc.type        || ""),
      status:       bc.is_visible ? "active" : "draft",
      variants,
      images
    };
  },

  toShopifyCustomer(bc) {
    const address = bc.addresses?.[0] || {};
    return {
      first_name:     String(bc.first_name || ""),
      last_name:      String(bc.last_name  || ""),
      email:          String(bc.email      || ""),
      phone:          String(bc.phone      || "") || undefined,
      verified_email: true,
      addresses: address.street_1 ? [{
        address1:   String(address.street_1    || ""),
        address2:   String(address.street_2    || ""),
        city:       String(address.city        || ""),
        province:   String(address.state       || ""),
        zip:        String(address.zip         || ""),
        country:    String(address.country_iso2 || "US"),
        first_name: String(bc.first_name       || ""),
        last_name:  String(bc.last_name        || "")
      }] : []
    };
  },

  toShopifyCollection(bc) {
    return {
      title:     String(bc.name        || "Untitled Collection"),
      body_html: String(bc.description || ""),
      published: bc.is_visible ?? true
    };
  },

  toShopifyOrder(bc) {
    const shipping = bc.shipping_addresses?.[0] || {};
    const billing  = bc.billing_address          || {};

    return {
      email:            String(billing.email || ""),
      financial_status: "paid",
      fulfillment_status: null,
      send_receipt:       false,
      send_fulfillment_receipt: false,
      line_items: (bc.products || []).map(item => ({
        title:      String(item.name        || "Item"),
        quantity:   Number(item.quantity)   || 1,
        price:      String(item.base_price  || "0.00"),
        sku:        String(item.sku         || ""),
        requires_shipping: true,
        taxable:    true
      })),
      shipping_address: shipping.street_1 ? {
        first_name: String(shipping.first_name    || ""),
        last_name:  String(shipping.last_name     || ""),
        address1:   String(shipping.street_1      || ""),
        address2:   String(shipping.street_2      || ""),
        city:       String(shipping.city          || ""),
        province:   String(shipping.state         || ""),
        zip:        String(shipping.zip           || ""),
        country:    String(shipping.country_iso2  || "US"),
        phone:      String(shipping.phone         || "")
      } : undefined,
      billing_address: billing.street_1 ? {
        first_name: String(billing.first_name   || ""),
        last_name:  String(billing.last_name    || ""),
        address1:   String(billing.street_1     || ""),
        address2:   String(billing.street_2     || ""),
        city:       String(billing.city         || ""),
        province:   String(billing.state        || ""),
        zip:        String(billing.zip          || ""),
        country:    String(billing.country_iso2 || "US"),
        phone:      String(billing.phone        || "")
      } : undefined
    };
  }
};