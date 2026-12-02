import React, { useMemo, useState } from "react";
import {
  Button,
  Card,
  Col,
  Empty,
  Input,
  Radio,
  Row,
  Select,
  Space,
  Tag,
  Typography,
  message,
} from "antd";
import { SearchOutlined, ShoppingCartOutlined } from "@ant-design/icons";
import { useCart } from "../../context/CartContext";

const { Title, Text } = Typography;

const PINK = "#ed6a73";

const SKIN_TYPE_FILTERS = [
  "All",
  "All Skin Type",
  "Oily Skin",
  "Sensitive Skin",
  "Dry Skin",
  "Combination Skin",
];

export default function ShopProductsPage({ products = [] }) {
  const { addItem } = useCart();
  const [search, setSearch] = useState("");
  const [skinFilter, setSkinFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortOrder, setSortOrder] = useState("none");

  const safeProducts = Array.isArray(products) ? products : [];

  const categoryOptions = useMemo(() => {
    const unique = new Set(
      safeProducts
        .map((p) => p.category_name || p.category)
        .filter(Boolean)
    );
    return ["All", ...Array.from(unique)];
  }, [safeProducts]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = safeProducts.filter((p) => {
      const matchesSearch =
        !q ||
        p.name?.toLowerCase().includes(q) ||
        p.brand?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q);

      const skin = (p.skin_type || "All Skin Type").toLowerCase();
      const matchesSkin =
        skinFilter === "All" || skin === skinFilter.toLowerCase();

      const cat = (p.category_name || p.category || "").toLowerCase();
      const matchesCat =
        categoryFilter === "All" || cat === categoryFilter.toLowerCase();

      return matchesSearch && matchesSkin && matchesCat;
    });

    if (sortOrder === "desc") {
      return [...list].sort((a, b) => Number(b.price) - Number(a.price));
    }
    if (sortOrder === "asc") {
      return [...list].sort((a, b) => Number(a.price) - Number(b.price));
    }
    return list;
  }, [safeProducts, search, skinFilter, categoryFilter, sortOrder]);

  function resetFilters() {
    setSearch("");
    setSkinFilter("All");
    setCategoryFilter("All");
    setSortOrder("none");
  }

  async function handleAdd(product) {
    const ok = await addItem(
      {
        id: product.id,
        name: product.name,
        description: product.description || "",
        price: Number(product.price || 0),
        stock: Number(product.stock ?? product.quantity ?? 10),
        image: product.product_image || product.image || "",
      },
      1
    );
    if (ok) {
      message.success(`${product.name} added to cart`);
    }
  }

  const pillStyle = (active) => ({
    backgroundColor: active ? "#ffe4ec" : "#ffffff",
    border: active ? `1px solid ${PINK}` : "1px solid #f3e8ee",
    color: active ? "#be185d" : "#374151",
    fontWeight: active ? 600 : 400,
    padding: "6px 14px",
    borderRadius: 20,
    width: "100%",
    margin: 0,
  });

  return (
    <div style={{ maxWidth: 1380, margin: "0 auto", padding: "20px 24px 64px" }}>
      <div
        style={{
          display: "flex",
          gap: 28,
          alignItems: "flex-start",
          flexWrap: "wrap",
        }}
      >
        {/* CLEAN BLUSH LEFT SIDEBAR (PUSHED FURTHER LEFT) */}
        <aside style={{ flex: "0 0 245px", maxWidth: "100%" }}>
          <Card
            style={{
              backgroundColor: "#fff7f9",
              borderColor: "#fbcfe8",
              borderRadius: 14,
              boxShadow: "0 2px 10px rgba(237, 106, 115, 0.06)",
            }}
            styles={{ body: { padding: 18 } }}
          >
            <div style={{ marginBottom: 18 }}>
              <Text
                strong
                style={{
                  color: "#831843",
                  fontSize: 13,
                  display: "block",
                  marginBottom: 6,
                }}
              >
                Search
              </Text>
              <Input
                allowClear
                prefix={<SearchOutlined style={{ color: PINK }} />}
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ borderRadius: 20, backgroundColor: "#ffffff" }}
              />
            </div>

            <div style={{ marginBottom: 18 }}>
              <Text
                strong
                style={{
                  color: "#831843",
                  fontSize: 13,
                  display: "block",
                  marginBottom: 8,
                }}
              >
                Skin Type
              </Text>
              <Radio.Group
                value={skinFilter}
                onChange={(e) => setSkinFilter(e.target.value)}
                style={{ width: "100%" }}
              >
                <Space direction="vertical" style={{ width: "100%" }} size={6}>
                  {SKIN_TYPE_FILTERS.map((item) => (
                    <Radio
                      key={item}
                      value={item}
                      style={pillStyle(skinFilter === item)}
                    >
                      {item}
                    </Radio>
                  ))}
                </Space>
              </Radio.Group>
            </div>

            <div style={{ marginBottom: 18 }}>
              <Text
                strong
                style={{
                  color: "#831843",
                  fontSize: 13,
                  display: "block",
                  marginBottom: 8,
                }}
              >
                Category
              </Text>
              <Radio.Group
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                style={{ width: "100%" }}
              >
                <Space direction="vertical" style={{ width: "100%" }} size={6}>
                  {categoryOptions.map((cat) => (
                    <Radio
                      key={cat}
                      value={cat}
                      style={pillStyle(categoryFilter === cat)}
                    >
                      {cat}
                    </Radio>
                  ))}
                </Space>
              </Radio.Group>
            </div>

            <div style={{ marginBottom: 14 }}>
              <Text
                strong
                style={{
                  color: "#831843",
                  fontSize: 13,
                  display: "block",
                  marginBottom: 6,
                }}
              >
                Sort by Price
              </Text>
              <Select
                value={sortOrder}
                onChange={setSortOrder}
                style={{ width: "100%" }}
                options={[
                  { value: "none", label: "No sort" },
                  { value: "desc", label: "Price: High to Low" },
                  { value: "asc", label: "Price: Low to High" },
                ]}
              />
            </div>

            <Button block onClick={resetFilters} style={{ borderRadius: 20 }}>
              Reset Filters
            </Button>
          </Card>
        </aside>

        {/* RIGHT PRODUCT GRID */}
        <main style={{ flex: 1, minWidth: 0 }}>
          <Title
            level={2}
            style={{ textAlign: "center", marginTop: 0, marginBottom: 24 }}
          >
            Our Products
          </Title>

          {filteredProducts.length === 0 ? (
            <Empty description="No products found.">
              <Button type="primary" onClick={resetFilters}>
                Reset Filters
              </Button>
            </Empty>
          ) : (
            <Row gutter={[20, 20]}>
              {filteredProducts.map((product) => {
                const stock = Number(product.stock ?? product.quantity ?? 10);
                const outOfStock = stock <= 0;

                return (
                  <Col xs={24} sm={12} lg={8} key={product.id}>
                    <Card
                      hoverable
                      style={{
                        borderRadius: 12,
                        height: "100%",
                        borderColor: "#f3e8ee",
                      }}
                      cover={
                        <div
                          style={{
                            height: 200,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            background: "#fafafa",
                            padding: 16,
                            borderTopLeftRadius: 12,
                            borderTopRightRadius: 12,
                          }}
                        >
                          <img
                            src={
                              product.product_image ||
                              product.image ||
                              "https://via.placeholder.com/180?text=Prettier"
                            }
                            alt={product.name}
                            style={{
                              maxHeight: "100%",
                              maxWidth: "100%",
                              objectFit: "contain",
                            }}
                          />
                        </div>
                      }
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginBottom: 8,
                        }}
                      >
                        <Tag color="pink">
                          {product.category_name || product.category || "Skincare"}
                        </Tag>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {outOfStock ? "Unavailable" : `${stock} in stock`}
                        </Text>
                      </div>

                      <Title level={5} style={{ margin: "4px 0" }}>
                        {product.name}
                      </Title>

                      <Text
                        type="secondary"
                        style={{
                          display: "block",
                          fontSize: 13,
                          minHeight: 38,
                          marginBottom: 12,
                        }}
                      >
                        {product.description || "Skincare treatment"}
                      </Text>

                      <div style={{ marginBottom: 12 }}>
                        <Text strong style={{ fontSize: 16, color: "#2563eb" }}>
                          ${Number(product.price || 0).toFixed(2)}
                        </Text>
                      </div>

                      <Button
                        type="primary"
                        block
                        icon={<ShoppingCartOutlined />}
                        disabled={outOfStock}
                        onClick={() => handleAdd(product)}
                        style={{
                          backgroundColor: outOfStock ? undefined : "#f48fb1",
                          borderColor: outOfStock ? undefined : "#f48fb1",
                          fontWeight: 600,
                        }}
                      >
                        {outOfStock ? "Unavailable" : "Add to Cart"}
                      </Button>
                    </Card>
                  </Col>
                );
              })}
            </Row>
          )}
        </main>
      </div>
    </div>
  );
}