import React, { useMemo, useState } from "react";
import {
  Button,
  Card,
  Col,
  Empty,
  Input,
  Modal,
  Descriptions,
  Radio,
  Row,
  Select,
  Space,
  Tag,
  Typography,
  App,
} from "antd";
import { SearchOutlined, ShoppingCartOutlined } from "@ant-design/icons";
import { useCart } from "../../context/CartContext";

const { Title, Text } = Typography;

const PINK = "#ed6a73";

function classificationNames(items) {
  return (Array.isArray(items) ? items : [])
    .map(item => typeof item === "string" ? item : item?.name)
    .filter(Boolean);
}

function skinNames(product) {
  return classificationNames(product.skin_types ?? product.skinTypes);
}



export default function ShopProductsPage({ products = [] }) {
  const { addItem, loading, merging, updating } = useCart();
  const { message } = App.useApp();
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState("");
  const [skinFilter, setSkinFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [sortOrder, setSortOrder] = useState("none");

  const safeProducts = Array.isArray(products) ? products : [];

  const skinOptions = useMemo(() => ["All", ...new Set(safeProducts.flatMap(p => skinNames(p)))], [safeProducts]);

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

      const skins = skinNames(p).map(s => s.toLowerCase());
      const matchesSkin =
        skinFilter === "All" || skins.includes(skinFilter.toLowerCase());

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
        stock: Number(product.stock ?? 0),
        image: product.image || "",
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
    <div className="prettier-catalog">
      <style>{`
        .prettier-catalog {
          padding: 24px 24px 64px;
        }
        .prettier-catalog-layout {
          display: grid;
          grid-template-columns: minmax(245px, 1fr) minmax(0, 1080px) minmax(0, 0.35fr);
          gap: 28px;
          align-items: start;
        }
        .prettier-catalog-filters {
          width: 245px;
          max-width: 100%;
          justify-self: center;
          position: sticky;
          top: 92px;
          max-height: calc(100dvh - 108px);
          overflow-y: auto;
          overscroll-behavior: contain;
          scrollbar-width: thin;
        }
        .prettier-catalog-card {
          display: flex;
          flex-direction: column;
        }
        .prettier-catalog-card > .ant-card-body {
          flex: 1;
          display: flex;
          flex-direction: column;
        }
        .prettier-catalog-card .catalog-description {
          flex: 1;
        }
        @media (max-width: 900px) {
          .prettier-catalog-layout {
            grid-template-columns: minmax(0, 1fr);
          }
          .prettier-catalog-filters {
            position: static;
            width: 100%;
            max-height: none;
            overflow: visible;
          }
        }
      `}</style>
      <div className="prettier-catalog-layout">
        <aside className="prettier-catalog-filters">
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
                  {skinOptions.map((item) => (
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
        <main style={{ minWidth: 0 }}>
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
                const stock = Number(product.stock ?? 0);
                const outOfStock = stock <= 0;

                return (
                  <Col xs={24} sm={12} lg={8} key={product.id}>
                    <Card
                      hoverable
                      className="prettier-catalog-card"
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
                              product.image || "/image/product-placeholder.svg"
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
                        className="catalog-description"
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

                      <Button block onClick={() => setSelected(product)} style={{ marginBottom: 8 }}>
                        View Details
                      </Button>
                      <Button
                        type="primary"
                        block
                        icon={<ShoppingCartOutlined />}
                        disabled={outOfStock || loading || merging || updating}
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
      <Modal
        title="Product Details"
        open={Boolean(selected)}
        onCancel={() => setSelected(null)}
        footer={null}
        width={720}
      >
        {selected && (
          <>
            <Row gutter={[24, 16]} align="middle">
              <Col xs={24} sm={10}>
                <img src={selected.image || "/image/product-placeholder.svg"}
                  alt={selected.name} style={{ width: "100%", height: 240, objectFit: "contain" }} />
              </Col>
              <Col xs={24} sm={14}>
                <Text type="secondary">{selected.brand_name || selected.brand?.name || selected.brand || ""}</Text>
                <Title level={3}>{selected.name}</Title>
                <Title level={4} style={{ color: PINK }}>${Number(selected.price).toFixed(2)}</Title>
                <Tag color={Number(selected.stock) > 0 ? "green" : "red"}>
                  {Number(selected.stock) > 0 ? `${selected.stock} in stock` : "Out of stock"}
                </Tag>
                <Button block type="primary" icon={<ShoppingCartOutlined />}
                  style={{ marginTop: 16 }}
                  disabled={Number(selected.stock ?? 0) <= 0 || loading || merging || updating}
                  onClick={() => handleAdd(selected)}>Add to Cart</Button>
              </Col>
            </Row>
            <Descriptions bordered column={1} style={{ marginTop: 24 }}>
              <Descriptions.Item label="Category">{selected.category_name || selected.category?.name || selected.category || "Not specified"}</Descriptions.Item>
              <Descriptions.Item label="Size">{selected.size_value && selected.size_unit ? `${selected.size_value} ${selected.size_unit}` : "Not specified"}</Descriptions.Item>
              <Descriptions.Item label="Skin Types">{skinNames(selected).join(", ") || "Not specified"}</Descriptions.Item>
              <Descriptions.Item label="Skin Concerns">{classificationNames(selected.skin_concerns ?? selected.skinConcerns).join(", ") || "Not specified"}</Descriptions.Item>
              <Descriptions.Item label="Description">{selected.description || "Not specified"}</Descriptions.Item>
              <Descriptions.Item label="Ingredients">{selected.ingredients || "Not specified"}</Descriptions.Item>
              <Descriptions.Item label="How to Use">{selected.how_to_use || "Not specified"}</Descriptions.Item>
            </Descriptions>
          </>
        )}
      </Modal>
    </div>
  );
}