import React, { useState } from "react";
import { Link } from "react-router";
import { useCart } from "../../context/CartContext";

import {
  Typography,
  Row,
  Col,
  Card,
  Button,
  Modal,
  Descriptions,
  Tag,
  Carousel,
  Space,
  Empty,
  Divider,
} from "antd";

import {
  ShoppingCartOutlined,
} from "@ant-design/icons";

import banner1 from "../../assets/banner1.png";
import banner2 from "../../assets/banner2.png";
import banner3 from "../../assets/banner3.png";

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



function Shop({ products }) {
  const [selected, setSelected] = useState(null);
  const { addItem, loading, merging, updating } = useCart();
  const safeProducts = Array.isArray(products) ? products : [];
  const newArrivals = safeProducts.slice(0, 6);
  const featuredProducts = safeProducts.slice(6, 12);
  async function handleAddToCart(product) {
    await addItem(product, 1);
  }

  return (
    <>
      {/* =====================================================
          CSS
      ===================================================== */}

      <style>{`

        /* =========================
           SHOP PAGE
        ========================= */

        .shop-page {
          max-width: 1440px;
          margin: 0 auto;
          padding: 30px 32px 60px;
          background: #ffffff;
          min-height: 100vh;
        }


        /* =========================
           HEADER
        ========================= */

        .shop-header {
          margin-bottom: 25px;
        }

        .shop-title {
          margin-bottom: 5px !important;
        }


        /* =========================
           BANNER
        ========================= */

        .shop-carousel {
          margin-bottom: 30px;
          overflow: hidden;
          border-radius: 12px;
        }

        .shop-carousel img {
          width: 100%;
          height: 800px;
          object-fit: cover;
          display: block;
          border-radius: 12px;
        }


        /* =========================
           SEARCH
        ========================= */

        .shop-filter-card {
          margin-bottom: 40px;
          border-radius: 12px;
        }


        /* =========================
           SECTION
        ========================= */

        .shop-section {
          margin-bottom: 50px;
        }



        /* =========================
           PRODUCT CARD
        ========================= */

        .shop-product-card {
          height: 100%;
          border-radius: 12px;
          overflow: hidden;
          transition: 0.3s;
        }

        .shop-page .shop-product-card {
          display: flex;
          flex-direction: column;
        }
        .shop-page .shop-product-card > .ant-card-body {
          flex: 1;
          display: flex;
          padding: 16px;
        }
        .shop-page .shop-product-card .ant-card-body > .ant-space {
          flex: 1;
        }
        .shop-page .shop-product-card .ant-card-body > .ant-space > .ant-space-item:nth-child(3) {
          flex: 1;
        }
        .shop-page .shop-product-card .product-name {
          font-size: 16px;
          min-height: 44px;
        }
        .shop-page .shop-product-card .ant-space-item:nth-child(3) > .ant-typography {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .shop-product-card:hover {
          transform: translateY(-5px);
        }


        /* =========================
           PRODUCT IMAGE
        ========================= */

        .product-image-wrapper {
          width: 100%;
          height: 180px;
          display: flex;
          align-items:center;
          justify-content:center;
          overflow: hidden;
        }

        .product-image {
          width: 100%;
          height: 100%;
          object-fit: contain;
          object-position:center;
          display: block;
          transition: 0.3s;
        }

        .shop-product-card:hover .product-image {
          transform: scale(1.04);
        }


        /* =========================
           PRODUCT NAME
        ========================= */

        .product-name {
          margin: 0 !important;
        }


        /* =========================
           PRICE
        ========================= */

        .product-price {
          color: #6360f8;
          font-size: 18px;
        }


        /* =========================
           ANT DESIGN BUTTON
        ========================= */

        .shop-page .ant-btn-primary {
          background: #ff9bfa;
          border-color: #ff9bfa;
        }

        .shop-page .ant-btn-primary:hover {
          background: #d95763 !important;
          border-color: #d95763 !important;
        }


        /* =========================
           MOBILE
        ========================= */

        @media (max-width: 768px) {

          .shop-page {
            padding: 20px;
          }

          .shop-carousel img {
            height: 220px;
          }

          .product-image-wrapper {
            height: 180px;
          }

        }

      `}</style>

      {/* =====================================================
          SHOP CONTENT
      ===================================================== */}

      <div className="shop-page">

        {/* =========================
            BANNER
        ========================= */}

        <Carousel autoplay arrows className="shop-carousel">
          <div>
            <img src={banner1} alt="Korean Beauty" />
          </div>

          <div>
            <img src={banner2} alt="Beauty Products" />
          </div>

          <div>
            <img src={banner3} alt="Korean Skincare" />
          </div>
        </Carousel>


        {/* =========================
            BEST SELLERS
        ========================= */}

        {featuredProducts.length > 0 && (
        <section className="shop-section">
          <Row justify="space-between" align="middle">
            <Col>
              <Title level={3}>Featured Products</Title>
            </Col>

            <Col>
              <Tag color="pink">Featured</Tag>
            </Col>
          </Row>

          <Divider />

          <Row gutter={[24, 24]}>
            {featuredProducts.map((product) => (
              <Col key={product.id} xs={24} sm={12} lg={8} xl={6}>
                <Card
                  hoverable
                  className="shop-product-card"
                  cover={
                    <div className="product-image-wrapper">
                      <img
                        src={product.image || "/image/product-placeholder.svg"}
                        alt={product.name}
                        className="product-image"
                      />
                    </div>
                  }
                >
                  <Space
                    direction="vertical"
                    size={8}
                    style={{
                      width: "100%",
                    }}
                  >
                    <Row justify="space-between" align="middle">
                      <Col>
                        <Tag color="pink">{product.category || "Beauty"}</Tag>
                      </Col>

                      <Col>
                        <Text type="secondary">{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</Text>
                      </Col>
                    </Row>

                    <Title level={4} className="product-name">
                      {product.name}
                    </Title>

                    <Text type="secondary">{product.description}</Text>



                    <Text strong className="product-price">
                      ${Number(product.price).toFixed(2)}
                    </Text>

                    <Button block onClick={() => setSelected(product)}>View Details</Button>
                    <Button
                      type="primary"
                      block
                      icon={<ShoppingCartOutlined />}
                      onClick={() => handleAddToCart(product)}
                      disabled={product.stock <= 0 || loading || merging || updating}
                    >
                      Add to Cart
                    </Button>
                  </Space>
                </Card>
              </Col>
            ))}
          </Row>
        </section>
        )}

        {/* =========================
    NEW ARRIVALS
========================= */}

        {newArrivals.length > 0 && (
          <section className="shop-section">
            <Row justify="space-between" align="middle">
              <Col>
                <Title level={3}>New Arrivals</Title>
              </Col>

              <Col>
                <Tag color="green">New</Tag>
              </Col>
            </Row>

            <Divider />

            <Row gutter={[24, 24]}>
              {newArrivals.map((product) => (
                <Col key={product.id} xs={24} sm={12} lg={8} xl={6}>
                  <Card
                    hoverable
                    className="shop-product-card"
                    cover={
                      <div className="product-image-wrapper">
                        <img
                          src={product.image || "/image/product-placeholder.svg"}
                          alt={product.name}
                          className="product-image"
                        />
                      </div>
                    }
                  >
                    <Space
                      direction="vertical"
                      size={8}
                      style={{
                        width: "100%",
                      }}
                    >
                      <Row justify="space-between" align="middle">
                        <Col>
                          <Tag color="pink">{product.category || "Beauty"}</Tag>
                        </Col>

                        <Col>
                          <Text type="secondary">{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</Text>
                        </Col>
                      </Row>

                      <Title level={4} className="product-name">
                        {product.name}
                      </Title>

                      <Text type="secondary">{product.description}</Text>



                      <Text strong className="product-price">
                        ${Number(product.price).toFixed(2)}
                      </Text>

                      <Button block onClick={() => setSelected(product)}>View Details</Button>
                      <Button
                        type="primary"
                        block
                        icon={<ShoppingCartOutlined />}
                        onClick={() => handleAddToCart(product)}
                        disabled={product.stock <= 0 || loading || merging || updating}
                      >
                        Add to Cart
                      </Button>
                    </Space>
                  </Card>
                </Col>
              ))}
            </Row>
          </section>
        )}

        {/* =========================
            NO RESULTS
        ========================= */}

        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <Link to="/shop/products"><Button type="primary">Browse All Products</Button></Link>
        </div>
        {safeProducts.length === 0 && (
          <Card>
            <Empty description="No products found" />
          </Card>
        )}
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
                  onClick={() => handleAddToCart(selected)}>Add to Cart</Button>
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
    </>
  );
}

export default Shop;
