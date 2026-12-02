import React, { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Empty,
  Form,
  Image,
  Input,
  Radio,
  Result,
  Row,
  Space,
  Steps,
  Tag,
  Typography,
  Upload,
  message,
} from "antd";
import {
  LockOutlined,
  MinusOutlined,
  PlusOutlined,
  QrcodeOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import { Link, useLocation, useNavigate } from "react-router";
import { useCart } from "../../context/CartContext";
import {
  createOrderApi,
  createSavedAddress,
  fetchSavedAddresses,
  uploadKhqrReceiptApi,
} from "../../services/cartCheckoutService";

const { Title, Text } = Typography;

const ORDERS_STORAGE_KEY = "prettier_orders_v1";

function loadSavedOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveOrderToHistory(order) {
  try {
    const existing = loadSavedOrders();
    const filtered = existing.filter((o) => o.id !== order.id);
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify([order, ...filtered]));
  } catch {
    // ignore storage errors
  }
}

function getTrackingStepIndex(order) {
  const status = (order?.order_status || "").toLowerCase();
  if (status.includes("deliver")) return 2;
  if (status.includes("ship") || status.includes("transit") || status.includes("prepar")) {
    return 1;
  }
  return 0;
}

export default function CartCheckoutPage({ user, authToken }) {
  const navigate = useNavigate();
  const location = useLocation();
  const isOrdersPage = location.pathname === "/shop/orders";

  const {
    items,
    loading,
    merging,
    mergeError,
    subtotal,
    deliveryFee,
    total,
    updateQuantity,
    removeItem,
    retryMerge,
    clearCartLocal,
  } = useCart();

  const [showCheckoutStep, setShowCheckoutStep] = useState(
    location.pathname === "/shop/checkout"
  );
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState(null);
  const [completedOrder, setCompletedOrder] = useState(null);
  const [orderHistory, setOrderHistory] = useState(loadSavedOrders);
  const [showTrackingView, setShowTrackingView] = useState(isOrdersPage);

  // KHQR receipt upload state
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptPreview, setReceiptPreview] = useState(null);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [receiptError, setReceiptError] = useState(null);

  const [addressForm] = Form.useForm();

  useEffect(() => {
    if (location.pathname === "/shop/checkout") {
      setShowCheckoutStep(true);
      setShowTrackingView(false);
    } else if (location.pathname === "/shop/orders") {
      setShowTrackingView(true);
      setOrderHistory(loadSavedOrders());
    } else {
      setShowTrackingView(false);
    }
  }, [location.pathname]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchSavedAddresses(authToken)
      .then((list) => {
        if (!active) return;
        setAddresses(list);
        const def = list.find((a) => a.is_default) || list[0];
        if (def) {
          setSelectedAddressId(def.id);
        } else {
          setUseNewAddress(true);
        }
      })
      .catch(() => {
        if (active) setUseNewAddress(true);
      });
    return () => {
      active = false;
    };
  }, [user, authToken]);

  useEffect(() => {
    return () => {
      if (receiptPreview) URL.revokeObjectURL(receiptPreview);
    };
  }, [receiptPreview]);

  function handleProceedToCheckout() {
    if (items.length === 0) {
      message.warning("Your cart is empty.");
      return;
    }
    if (!user) {
      navigate("/shop/login", { state: { redirectTo: "/shop/checkout" } });
      return;
    }
    setShowCheckoutStep(true);
    setTimeout(() => {
      document
        .getElementById("checkout-section")
        ?.scrollIntoView({ behavior: "smooth" });
    }, 50);
  }

  async function resolveDeliveryAddress() {
    if (!useNewAddress) {
      return (
        addresses.find((a) => String(a.id) === String(selectedAddressId)) ||
        null
      );
    }
    const values = await addressForm.validateFields();
    const saved = await createSavedAddress(values, authToken);
    setAddresses((prev) => [...prev, saved]);
    setSelectedAddressId(saved.id);
    setUseNewAddress(false);
    return saved;
  }

  async function handlePlaceOrder() {
    if (submittingOrder) return;
    setCheckoutError(null);

    if (!user) {
      navigate("/shop/login", { state: { redirectTo: "/shop/checkout" } });
      return;
    }

    if (items.length === 0) {
      setCheckoutError("Cannot place an order with an empty cart.");
      return;
    }

    setSubmittingOrder(true);
    try {
      const address = await resolveDeliveryAddress();
      if (!address) {
        setCheckoutError("Please select or enter a valid delivery address.");
        setSubmittingOrder(false);
        return;
      }

      const order = await createOrderApi(
        { items, address, paymentMethod },
        authToken
      );

      saveOrderToHistory(order);
      setOrderHistory(loadSavedOrders());
      setCompletedOrder(order);
      setShowTrackingView(false);
      clearCartLocal();
      message.success(`Order ${order.reference || order.id} created.`);
    } catch (err) {
      setCheckoutError(err?.message || "Unable to complete checkout.");
    } finally {
      setSubmittingOrder(false);
    }
  }

  function handleReceiptChange(info) {
    const file = info.file?.originFileObj || info.file;
    setReceiptError(null);
    if (!file) return;

    if (receiptPreview) URL.revokeObjectURL(receiptPreview);
    setReceiptFile(file);
    setReceiptPreview(URL.createObjectURL(file));
  }

  async function handleUploadReceipt() {
    if (!completedOrder || !receiptFile || uploadingReceipt) return;
    setUploadingReceipt(true);
    setReceiptError(null);

    try {
      const res = await uploadKhqrReceiptApi(
        completedOrder.id,
        receiptFile,
        authToken
      );
      const updatedOrder = {
        ...completedOrder,
        payment_status: res.payment_status || "Pending Verification",
      };
      setCompletedOrder(updatedOrder);
      saveOrderToHistory(updatedOrder);
      setOrderHistory(loadSavedOrders());
      message.success("Receipt uploaded. Status: Pending Verification.");
    } catch (err) {
      setReceiptError(err?.message || "Failed to upload receipt.");
    } finally {
      setUploadingReceipt(false);
    }
  }

  // DEDICATED ORDER DETAILS & TRACKING VIEW
  if (showTrackingView || (isOrdersPage && !completedOrder)) {
    const ordersToShow =
      orderHistory.length > 0
        ? orderHistory
        : completedOrder
        ? [completedOrder]
        : [];

    return (
      <div style={{ maxWidth: 880, margin: "32px auto 64px", padding: "0 20px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 24,
          }}
        >
          <Title level={2} style={{ margin: 0 }}>
            Order Details & Tracking
          </Title>
          <Space>
            {completedOrder && (
              <Button onClick={() => setShowTrackingView(false)}>
                Back to Receipt
              </Button>
            )}
            <Button type="primary" onClick={() => navigate("/shop/products")}>
              Continue Shopping
            </Button>
          </Space>
        </div>

        {ordersToShow.length === 0 ? (
          <Card style={{ borderRadius: 12 }}>
            <Empty description="No orders found yet.">
              <Button type="primary" onClick={() => navigate("/shop/products")}>
                Browse Products
              </Button>
            </Empty>
          </Card>
        ) : (
          <Space direction="vertical" size={20} style={{ width: "100%" }}>
            {ordersToShow.map((ord) => {
              const addr = ord.address || {};
              return (
                <Card
                  key={ord.id || ord.reference}
                  title={`Order ${ord.reference || ord.id}`}
                  style={{ borderRadius: 12 }}
                >
                  <Space wrap style={{ marginBottom: 16 }}>
                    <Tag color="blue">
                      Order Status: {ord.order_status || "Pending"}
                    </Tag>
                    <Tag color="gold">
                      Payment Status: {ord.payment_status || "Unpaid"}
                    </Tag>
                    <Tag>Method: {ord.payment_method || "COD"}</Tag>
                  </Space>

                  <Steps
                    current={getTrackingStepIndex(ord)}
                    size="small"
                    style={{ marginBottom: 20 }}
                    items={[
                      { title: "Order Placed" },
                      {
                        title:
                          ord.payment_method === "KHQR"
                            ? "Payment & Prep"
                            : "Preparing Delivery",
                      },
                      { title: "Delivered" },
                    ]}
                  />

                  {(ord.items || []).map((item) => (
                    <div
                      key={item.productId || item.name}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        padding: "8px 0",
                        borderBottom: "1px solid #f0f0f0",
                      }}
                    >
                      <Text>
                        {item.name} × {item.quantity}
                      </Text>
                      <Text strong>
                        ${(Number(item.price) * Number(item.quantity)).toFixed(2)}
                      </Text>
                    </div>
                  ))}

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginTop: 12,
                    }}
                  >
                    <Text>Subtotal</Text>
                    <Text>${Number(ord.subtotal ?? 0).toFixed(2)}</Text>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <Text>Delivery Fee</Text>
                    <Text>${Number(ord.delivery_fee ?? 1).toFixed(2)}</Text>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginTop: 8,
                    }}
                  >
                    <Title level={5} style={{ margin: 0 }}>
                      Total
                    </Title>
                    <Title level={5} style={{ margin: 0 }}>
                      ${Number(ord.total ?? 0).toFixed(2)}
                    </Title>
                  </div>

                  <Divider style={{ margin: "14px 0" }} />
                  <Text strong>Delivery Address: </Text>
                  <Text>
                    {[
                      addr.recipient,
                      addr.phone,
                      addr.house_number,
                      addr.street,
                      addr.commune_sangkat,
                      addr.district_khan,
                      addr.province_city,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </Text>
                </Card>
              );
            })}
          </Space>
        )}
      </div>
    );
  }

  // POST-ORDER CONFIRMATION RECEIPT
  if (completedOrder) {
    const addr = completedOrder.address || {};
    return (
      <div style={{ maxWidth: 820, margin: "32px auto", padding: "0 20px" }}>
        <Result
          status="success"
          title={`Order Confirmed — ${completedOrder.reference || completedOrder.id}`}
          subTitle="Your order has been recorded. Payment status and order status are tracked separately."
        />

        <Card title="Order Summary" style={{ marginBottom: 16 }}>
          <Space wrap style={{ marginBottom: 12 }}>
            <Tag color="blue">
              Order Status: {completedOrder.order_status || "Pending"}
            </Tag>
            <Tag color="gold">
              Payment Status: {completedOrder.payment_status || "Unpaid"}
            </Tag>
            <Tag>Method: {completedOrder.payment_method}</Tag>
          </Space>

          {(completedOrder.items || []).map((item) => (
            <div
              key={item.productId}
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "8px 0",
                borderBottom: "1px solid #f0f0f0",
              }}
            >
              <Text>
                {item.name} × {item.quantity}
              </Text>
              <Text strong>
                ${(Number(item.price) * Number(item.quantity)).toFixed(2)}
              </Text>
            </div>
          ))}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 12,
            }}
          >
            <Text>Subtotal</Text>
            <Text>${Number(completedOrder.subtotal ?? subtotal).toFixed(2)}</Text>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <Text>Delivery Fee</Text>
            <Text>${Number(completedOrder.delivery_fee ?? 1).toFixed(2)}</Text>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 8,
            }}
          >
            <Title level={5} style={{ margin: 0 }}>
              Total
            </Title>
            <Title level={5} style={{ margin: 0 }}>
              ${Number(completedOrder.total ?? total).toFixed(2)}
            </Title>
          </div>

          <Divider />
          <Text strong>Delivery Address: </Text>
          <Text>
            {[
              addr.recipient,
              addr.phone,
              addr.house_number,
              addr.street,
              addr.commune_sangkat,
              addr.district_khan,
              addr.province_city,
            ]
              .filter(Boolean)
              .join(", ")}
          </Text>
        </Card>

        {completedOrder.payment_method === "KHQR" && (
          <Card
            title="KHQR Payment & Receipt Upload"
            style={{ marginBottom: 16 }}
          >
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 12 }}
              message="Mock KHQR Display — Non-Payable Placeholder"
              description={`Amount: $${Number(completedOrder.total).toFixed(
                2
              )} | Reference: ${
                completedOrder.khqr?.reference || completedOrder.reference
              }. Manual bank verification applies; uploading a receipt sets payment status to Pending Verification.`}
            />

            <div
              style={{
                width: 180,
                height: 180,
                border: "1px dashed #d9d9d9",
                borderRadius: 8,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 16,
                background: "#fafafa",
              }}
            >
              <QrcodeOutlined style={{ fontSize: 48 }} />
              <Text type="secondary" style={{ fontSize: 12, marginTop: 8 }}>
                MOCK KHQR PLACEHOLDER
              </Text>
            </div>

            {receiptError && (
              <Alert
                type="error"
                showIcon
                style={{ marginBottom: 12 }}
                message={receiptError}
              />
            )}

            <Space direction="vertical" style={{ width: "100%" }}>
              <Upload
                accept="image/jpeg,image/png,image/webp"
                maxCount={1}
                beforeUpload={() => false}
                onChange={handleReceiptChange}
                showUploadList={false}
              >
                <Button icon={<UploadOutlined />}>Select Receipt Image</Button>
              </Upload>

              {receiptPreview && (
                <img
                  src={receiptPreview}
                  alt="Receipt preview"
                  style={{
                    maxWidth: 220,
                    borderRadius: 8,
                    border: "1px solid #eee",
                  }}
                />
              )}

              <Button
                type="primary"
                disabled={!receiptFile}
                loading={uploadingReceipt}
                onClick={handleUploadReceipt}
              >
                Upload Receipt
              </Button>
            </Space>
          </Card>
        )}

        <Space>
          <Button
            type="primary"
            onClick={() => {
              setShowTrackingView(true);
              navigate("/shop/orders");
            }}
          >
            View Order Details & Tracking
          </Button>
          <Button onClick={() => navigate("/shop/products")}>
            Continue Shopping
          </Button>
        </Space>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1120, margin: "36px auto 64px", padding: "0 24px" }}>
      <Title level={2} style={{ marginBottom: 24, fontWeight: 700 }}>
        Shopping Cart
      </Title>

      {mergeError && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 20 }}
          message="Cart Merge Issue"
          description={mergeError}
          action={
            <Button size="small" loading={merging} onClick={retryMerge}>
              Retry Merge
            </Button>
          }
        />
      )}

      {items.length === 0 && !loading ? (
        <Card style={{ borderRadius: 12 }}>
          <Empty description="Your cart is currently empty.">
            <Link to="/shop/products">
              <Button type="primary">Browse Products</Button>
            </Link>
          </Empty>
        </Card>
      ) : (
        <>
          {/* TWO-COLUMN CART + ORDER SUMMARY LAYOUT */}
          <Row gutter={[28, 24]} align="top">
            {/* LEFT COLUMN: CART ITEMS CARD + CONTINUE SHOPPING */}
            <Col xs={24} lg={16}>
              <Card
                loading={loading}
                style={{
                  borderRadius: 12,
                  borderColor: "#e5e7eb",
                  boxShadow: "0 1px 4px rgba(0,0,0,0.03)",
                }}
                styles={{ body: { padding: "8px 24px" } }}
              >
                {items.map((item, idx) => {
                  const lineTotal = (
                    Number(item.price) * Number(item.quantity)
                  ).toFixed(2);
                  const isAtMaxStock =
                    Number.isFinite(item.stock) && item.quantity >= item.stock;

                  return (
                    <div
                      key={item.productId}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 16,
                        padding: "20px 0",
                        borderBottom:
                          idx < items.length - 1
                            ? "1px solid #f0f0f0"
                            : "none",
                      }}
                    >
                      {/* Product Image + Name & Description */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 16,
                          flex: "1 1 240px",
                          minWidth: 0,
                        }}
                      >
                        <Image
                          src={
                            item.image ||
                            "https://via.placeholder.com/72?text=Skincare"
                          }
                          alt={item.name}
                          width={72}
                          height={72}
                          preview={false}
                          style={{
                            objectFit: "cover",
                            borderRadius: 8,
                            border: "1px solid #f0f0f0",
                            flexShrink: 0,
                          }}
                          fallback="https://via.placeholder.com/72?text=Skincare"
                        />
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontWeight: 700,
                              fontSize: 15,
                              color: "#1f2937",
                              marginBottom: 4,
                            }}
                          >
                            {item.name}
                          </div>
                          <Text
                            type="secondary"
                            style={{
                              fontSize: 12,
                              display: "block",
                              lineHeight: 1.4,
                            }}
                          >
                            {item.description ||
                              "Gentle daily skincare formula."}
                          </Text>
                        </div>
                      </div>

                      {/* Unit Price */}
                      <Text
                        style={{
                          fontSize: 14,
                          color: "#4b5563",
                          minWidth: 64,
                          textAlign: "right",
                        }}
                      >
                        ${Number(item.price).toFixed(2)}
                      </Text>

                      {/* Quantity - 1 + Stepper */}
                      <Space size={8} align="center">
                        <Button
                          size="small"
                          icon={<MinusOutlined style={{ fontSize: 11 }} />}
                          aria-label={`Decrease quantity of ${item.name}`}
                          onClick={() =>
                            updateQuantity(item.productId, item.quantity - 1)
                          }
                          style={{ width: 28, height: 28, padding: 0 }}
                        />
                        <Text
                          strong
                          style={{
                            minWidth: 22,
                            textAlign: "center",
                            display: "inline-block",
                          }}
                        >
                          {item.quantity}
                        </Text>
                        <Button
                          size="small"
                          icon={<PlusOutlined style={{ fontSize: 11 }} />}
                          aria-label={`Increase quantity of ${item.name}`}
                          disabled={isAtMaxStock}
                          onClick={() =>
                            updateQuantity(item.productId, item.quantity + 1)
                          }
                          style={{ width: 28, height: 28, padding: 0 }}
                        />
                      </Space>

                      {/* Line Subtotal */}
                      <Text
                        strong
                        style={{
                          fontSize: 14,
                          minWidth: 68,
                          textAlign: "right",
                          color: "#111827",
                        }}
                      >
                        ${lineTotal}
                      </Text>

                      {/* Red Remove Button */}
                      <Button
                        danger
                        type="primary"
                        size="small"
                        onClick={() => removeItem(item.productId)}
                        style={{
                          backgroundColor: "#dc2626",
                          borderColor: "#dc2626",
                          fontWeight: 500,
                          borderRadius: 6,
                        }}
                      >
                        Remove
                      </Button>
                    </div>
                  );
                })}
              </Card>

              <div style={{ marginTop: 16 }}>
                <Button
                  onClick={() => navigate("/shop/products")}
                  style={{
                    borderRadius: 6,
                    color: "#374151",
                    borderColor: "#d1d5db",
                  }}
                >
                  Continue Shopping
                </Button>
              </div>
            </Col>

            {/* RIGHT COLUMN: MINT ORDER SUMMARY CARD */}
            <Col xs={24} lg={8}>
              <Card
                style={{
                  backgroundColor: "#eaf7ef",
                  borderColor: "#ccebd7",
                  borderRadius: 12,
                }}
                styles={{ body: { padding: 24 } }}
              >
                <Title
                  level={4}
                  style={{
                    color: "#2e7d5b",
                    marginTop: 0,
                    marginBottom: 20,
                    fontWeight: 700,
                  }}
                >
                  Order Summary
                </Title>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 10,
                  }}
                >
                  <Text style={{ color: "#374151" }}>Subtotal</Text>
                  <Text strong>${subtotal.toFixed(2)}</Text>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: 14,
                  }}
                >
                  <Text style={{ color: "#374151" }}>Delivery Fee</Text>
                  <Text strong>${deliveryFee.toFixed(2)}</Text>
                </div>

                <Divider style={{ margin: "14px 0", borderColor: "#cde6d6" }} />

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 16,
                  }}
                >
                  <Text strong style={{ fontSize: 16, color: "#111827" }}>
                    Total
                  </Text>
                  <Text strong style={{ fontSize: 18, color: "#111827" }}>
                    ${total.toFixed(2)}
                  </Text>
                </div>

                <div
                  style={{
                    backgroundColor: "#ffffff",
                    border: "1px solid #d1fae5",
                    borderRadius: 6,
                    padding: "8px 12px",
                    marginBottom: 18,
                    fontSize: 12,
                    color: "#2e7d5b",
                  }}
                >
                  Fixed $1.00 delivery per order · COD or KHQR accepted
                </div>

                {!user ? (
                  <Button
                    type="primary"
                    block
                    size="large"
                    icon={<LockOutlined />}
                    onClick={handleProceedToCheckout}
                    style={{
                      backgroundColor: "#63a375",
                      borderColor: "#63a375",
                      fontWeight: 600,
                      borderRadius: 6,
                    }}
                  >
                    Sign In to Checkout
                  </Button>
                ) : (
                  <Button
                    type="primary"
                    block
                    size="large"
                    onClick={handleProceedToCheckout}
                    style={{
                      backgroundColor: "#63a375",
                      borderColor: "#63a375",
                      fontWeight: 600,
                      borderRadius: 6,
                    }}
                  >
                    Proceed to Checkout
                  </Button>
                )}

                <Text
                  type="secondary"
                  style={{
                    display: "block",
                    textAlign: "center",
                    fontSize: 11,
                    marginTop: 10,
                  }}
                >
                  Secure checkout · Payment status tracked separately
                </Text>
              </Card>
            </Col>
          </Row>

          {/* CHECKOUT DETAILS (SHOWN WHEN LOGGED IN & CHECKOUT CLICKED) */}
          {user && showCheckoutStep && (
            <div id="checkout-section" style={{ marginTop: 32 }}>
              <Row gutter={[28, 24]}>
                <Col xs={24} lg={16}>
                  <Card
                    title="1. Delivery Address"
                    style={{ borderRadius: 12, marginBottom: 24 }}
                  >
                    {addresses.length > 0 && (
                      <Radio.Group
                        style={{ width: "100%", marginBottom: 16 }}
                        value={useNewAddress ? "NEW" : selectedAddressId}
                        onChange={(e) => {
                          if (e.target.value === "NEW") {
                            setUseNewAddress(true);
                          } else {
                            setUseNewAddress(false);
                            setSelectedAddressId(e.target.value);
                          }
                        }}
                      >
                        <Space direction="vertical" style={{ width: "100%" }}>
                          {addresses.map((addr) => (
                            <Radio key={addr.id} value={addr.id}>
                              <strong>{addr.recipient}</strong> ({addr.phone}) —{" "}
                              {[
                                addr.house_number,
                                addr.street,
                                addr.commune_sangkat,
                                addr.district_khan,
                                addr.province_city,
                              ]
                                .filter(Boolean)
                                .join(", ")}
                              {addr.is_default && (
                                <Tag color="pink" style={{ marginLeft: 8 }}>
                                  Default
                                </Tag>
                              )}
                            </Radio>
                          ))}
                          <Radio value="NEW">Use a new address</Radio>
                        </Space>
                      </Radio.Group>
                    )}

                    {useNewAddress && (
                      <Form form={addressForm} layout="vertical">
                        <Row gutter={16}>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="recipient"
                              label="Recipient Name"
                              rules={[
                                {
                                  required: true,
                                  message: "Recipient is required",
                                },
                              ]}
                            >
                              <Input />
                            </Form.Item>
                          </Col>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="phone"
                              label="Phone Number"
                              rules={[
                                {
                                  required: true,
                                  message: "Phone number is required",
                                },
                              ]}
                            >
                              <Input />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Row gutter={16}>
                          <Col xs={24} sm={8}>
                            <Form.Item
                              name="province_city"
                              label="Province / City"
                              rules={[
                                {
                                  required: true,
                                  message: "Province or city is required",
                                },
                              ]}
                            >
                              <Input />
                            </Form.Item>
                          </Col>
                          <Col xs={24} sm={8}>
                            <Form.Item
                              name="district_khan"
                              label="District / Khan"
                              rules={[
                                {
                                  required: true,
                                  message: "District or khan is required",
                                },
                              ]}
                            >
                              <Input />
                            </Form.Item>
                          </Col>
                          <Col xs={24} sm={8}>
                            <Form.Item
                              name="commune_sangkat"
                              label="Commune / Sangkat"
                              rules={[
                                {
                                  required: true,
                                  message: "Commune or sangkat is required",
                                },
                              ]}
                            >
                              <Input />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Row gutter={16}>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="street"
                              label="Street"
                              rules={[
                                { required: true, message: "Street is required" },
                              ]}
                            >
                              <Input />
                            </Form.Item>
                          </Col>
                          <Col xs={24} sm={12}>
                            <Form.Item
                              name="house_number"
                              label="House Number"
                              rules={[
                                {
                                  required: true,
                                  message: "House number is required",
                                },
                              ]}
                            >
                              <Input />
                            </Form.Item>
                          </Col>
                        </Row>

                        <Form.Item
                          name="instructions"
                          label="Delivery Instructions (Optional)"
                        >
                          <Input />
                        </Form.Item>
                        <Form.Item
                          name="maps_link"
                          label="Google Maps Link (Optional)"
                        >
                          <Input />
                        </Form.Item>
                      </Form>
                    )}
                  </Card>

                  <Card title="2. Payment Method" style={{ borderRadius: 12 }}>
                    <Radio.Group
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      style={{ marginBottom: 16 }}
                    >
                      <Space direction="vertical">
                        <Radio value="COD">
                          Cash on Delivery (COD) — Paid to driver at handover;
                          no separate verification needed.
                        </Radio>
                        <Radio value="KHQR">
                          KHQR — Displays amount and reference; manual
                          verification applies after receipt upload.
                        </Radio>
                      </Space>
                    </Radio.Group>

                    {checkoutError && (
                      <Alert
                        type="error"
                        showIcon
                        style={{ marginBottom: 16 }}
                        message={checkoutError}
                      />
                    )}

                    <Button
                      type="primary"
                      size="large"
                      loading={submittingOrder}
                      disabled={submittingOrder || items.length === 0}
                      onClick={handlePlaceOrder}
                      style={{
                        backgroundColor: "#63a375",
                        borderColor: "#63a375",
                        fontWeight: 600,
                      }}
                    >
                      Place Order (${total.toFixed(2)})
                    </Button>
                  </Card>
                </Col>
              </Row>
            </div>
          )}
        </>
      )}
    </div>
  );
}