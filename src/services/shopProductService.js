import { apiRequest } from "./api";
import { getProductImageUrl } from "./productImageService";

function normalizeProduct(product) {
  const image =
    getProductImageUrl(product.product_image) ||
    "/image/product-placeholder.svg";

  return {
    ...product,
    id: product.id,
    name: product.name,
    description: product.description || "",
    price: Number(product.price),
    stock: Number(product.stock ?? 0),

    category_id: product.category_id,
    category: product.category?.name || "Uncategorized",
    category_name: product.category?.name || "Uncategorized",

    brand_id: product.brand_id,
    brand: product.brand?.name || "",
    brand_name: product.brand?.name || "",

    skin_types: product.skin_types || [],
    skin_concerns: product.skin_concerns || [],

    image,
    product_image: image,

    is_active: Boolean(product.is_active),
    size_value: product.size_value,
    size_unit: product.size_unit,
    ingredients: product.ingredients || "",
    how_to_use: product.how_to_use || "",
  };
}

export async function fetchShopProducts(signal) {
  const products = [];
  let page = 1;
  let lastPage = 1;

  do {
    const response = await apiRequest(
      `/product?per_page=100&page=${page}&sortBy=id&sortDir=desc`,
      { signal }
    );

    if (!Array.isArray(response.data)) {
      throw new Error("Invalid product response from server.");
    }

    products.push(...response.data.map(normalizeProduct));

    lastPage = Number(response.last_page || 1);
    page += 1;
  } while (page <= lastPage);

  return products;
}