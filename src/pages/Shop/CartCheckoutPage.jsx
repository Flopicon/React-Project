import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import {
  Alert,
  Button,
  Descriptions,
  Divider,
  Input,
  Modal,
  Radio,
  Select,
  Switch,
  Tag,
  Upload,
} from "antd";
import { UploadOutlined } from "@ant-design/icons";
import { useCart } from "../../context/CartContext";
import {
  createOrderApi,
  createSavedAddress,
  fetchSavedAddresses,
  uploadKhqrReceiptApi,
} from "../../services/cartCheckoutService";

const CAMBODIA_LOCATIONS = {
  "Phnom Penh": [
    "Chamkar Mon",
    "Daun Penh",
    "Prampir Makara",
    "Tuol Kork",
    "Dangkao",
    "Mean Chey",
    "Russey Keo",
    "Sen Sok",
    "Pur Sen Chey",
    "Chroy Changvar",
    "Prek Pnov",
    "Chbar Ampov",
    "Boeng Keng Kang",
    "Kamboul",
  ],
  "Banteay Meanchey": [
    "Serei Saophoan",
    "Poipet",
    "Mongkol Borei",
    "Phnum Srok",
    "Preah Netr Preah",
    "Ou Chrov",
    "Svay Chek",
    "Malai",
    "Thma Puok",
  ],
  Battambang: [
    "Battambang",
    "Banan",
    "Thma Koul",
    "Ek Phnom",
    "Moung Ruessei",
    "Ratanak Mondol",
    "Sangkae",
    "Samlout",
    "Sampov Lun",
    "Phnum Proek",
    "Kamrieng",
    "Koas Krala",
    "Rukhak Kiri",
    "Bavel",
  ],
  "Kampong Cham": [
    "Kampong Cham",
    "Batheay",
    "Chamkar Leu",
    "Cheung Prey",
    "Kampong Siem",
    "Kang Meas",
    "Kaoh Soutin",
    "Prey Chhor",
    "Srei Santhor",
    "Stueng Trang",
  ],
  "Kampong Chhnang": [
    "Kampong Chhnang",
    "Baribour",
    "Chol Kiri",
    "Kampong Leaeng",
    "Kampong Tralach",
    "Rolea B'ier",
    "Sameakki Mean Chey",
    "Tuek Phos",
  ],
  "Kampong Speu": [
    "Chbar Mon",
    "Oudong Me Chey",
    "Basedth",
    "Kong Pisei",
    "Aoral",
    "Phnum Sruoch",
    "Samraong Tong",
    "Thpong",
  ],
  "Kampong Thom": [
    "Steung Saen",
    "Baray",
    "Kampong Svay",
    "Prasat Ballangk",
    "Prasat Sambour",
    "Sandan",
    "Santuk",
    "Stoung",
    "Taing Kouk",
  ],
  Kampot: [
    "Kampot",
    "Bokor",
    "Angkor Chey",
    "Banteay Meas",
    "Chhuk",
    "Chum Kiri",
    "Dang Tong",
    "Kampong Trach",
    "Tuek Chhou",
  ],
  Kandal: [
    "Ta Khmau",
    "Sampov Poun",
    "Arey Ksat",
    "Kandal Stueng",
    "Kien Svay",
    "KhSach Kandal",
    "Kaoh Thum",
    "Leuk Daek",
    "Lvea Aem",
    "Mukh Kampul",
    "Angk Snuol",
    "Ponhea Lueu",
    "S'ang",
  ],
  Kep: ["Kep", "Damnak Chang'aeur"],
  "Koh Kong": [
    "Khemarak Phoumin",
    "Botum Sakor",
    "Kiri Sakor",
    "Koh Kong",
    "Mondol Seima",
    "Srae Ambel",
    "Thma Bang",
  ],
  "Kratié": [
    "Kratié",
    "Chhloung",
    "Prek Prasab",
    "Sambour",
    "Snuol",
    "Chetr Borei",
  ],
  Mondulkiri: [
    "Senmonorom",
    "Kaev Seima",
    "Kaoh Nheaek",
    "Ou Reang",
    "Pech Chreada",
  ],
  "Oddar Meanchey": [
    "Samraong",
    "Anlong Veng",
    "Banteay Ampil",
    "Chong Kal",
    "Trapeang Prasat",
  ],
  Pailin: ["Pailin", "Sala Krau"],
  "Preah Sihanouk": [
    "Sihanoukville",
    "Kampong Seila",
    "Koh Rong",
    "Prey Nob",
    "Stung Hav",
  ],
  "Preah Vihear": [
    "Preah Vihear",
    "Chey Saen",
    "Chhaeb",
    "Choam Ksant",
    "Kulen",
    "Rovieng",
    "Tbaeng Meanchey",
  ],
  "Prey Veng": [
    "Prey Veng",
    "Ba Phnum",
    "Kamchay Mear",
    "Kanhchriech",
    "Me Sang",
    "Peam Chor",
    "Peam Ro",
    "Pea Reang",
    "Preah Sdach",
    "Pur Rieng",
    "Sithor Kandal",
    "Svay Antor",
  ],
  Pursat: [
    "Pursat",
    "Bakan",
    "Kandieng",
    "Krakor",
    "Phnum Kravanh",
    "Veal Veng",
  ],
  Ratanakiri: [
    "Banlung",
    "Andoung Meas",
    "Ban Lung",
    "Bar Kaev",
    "Koun Mom",
    "Lumphat",
    "Ou Chum",
    "Ou Ya Dav",
    "Ta Veaeng",
  ],
  "Siem Reap": [
    "Siem Reap",
    "Run Ta Aek",
    "Angkor Chum",
    "Angkor Thom",
    "Banteay Srei",
    "Chi Kraeng",
    "Kralanh",
    "Puok",
    "Prasat Bakong",
    "Soutr Nikom",
    "Srei Snam",
    "Svay Leu",
    "Varin",
  ],
  "Stung Treng": [
    "Stung Treng",
    "Sesan",
    "Siem Bouk",
    "Siem Pang",
    "Thala Barivat",
  ],
  "Svay Rieng": [
    "Svay Rieng",
    "Bavet",
    "Chantrea",
    "Kampong Rou",
    "Romeas Haek",
    "Rumduol",
    "Svay Chrum",
    "Svay Teab",
  ],
  "Takéo": [
    "Doun Kaev",
    "Angkor Borei",
    "Bati",
    "Bourei Cholsar",
    "Kiri Vong",
    "Kaoh Andaet",
    "Prey Kabbas",
    "Samraong",
    "Tram Kak",
    "Treang",
  ],
  "Tboung Khmum": [
    "Suong",
    "Dambae",
    "Krouch Chhmar",
    "Memot",
    "Ou Reang Ov",
    "Ponhea Kraek",
    "Tboung Khmum",
  ],
};

const PROVINCE_OPTIONS = Object.keys(CAMBODIA_LOCATIONS).map((city) => ({
  label: city,
  value: city,
}));

function formatAddressLine(addr) {
  if (!addr) return "";
  return [
    addr.house_number,
    addr.street,
    addr.commune_sangkat,
    addr.district_khan,
    addr.province_city,
    addr.postal_code,
  ]
    .filter(Boolean)
    .join(", ");
}

export default function CartCheckoutPage({ user, authToken, onLogout }) {
  const navigate = useNavigate();
  const [switchingAccount, setSwitchingAccount] = useState(false);
  const isBlocked = Boolean(user && user.role !== "customer");
  const {
    items,
    subtotal,
    deliveryFee,
    total,
    updateQuantity,
    removeItem,
    clearCartLocal,
    loading, merging, updating, mergeError, retryMerge, canCheckout, hasUnavailableItems,
  } = useCart();

  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    recipient: user?.name || "",
    phone: "",
    house_number: "",
    street: "",
    commune_sangkat: "",
    district_khan: "",
    province_city: "Phnom Penh",
    postal_code: "",
    is_default: true,
  });

  // "cod" | "khqr"
  const [paymentMethod, setPaymentMethod] = useState("cod");
  // "form" -> "khqr_payment" (KHQR only) -> "confirmed"
  const [modalStage, setModalStage] = useState("form");
  const [activeOrder, setActiveOrder] = useState(null);
  const [receiptFile, setReceiptFile] = useState(null);
  const [receiptPreviewUrl, setReceiptPreviewUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const submissionLock = useRef(false);
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!checkoutOpen || modalStage !== "khqr_payment") return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [checkoutOpen, modalStage]);
  const expired = !activeOrder?.expires_at || !(Date.parse(activeOrder.expires_at) > now);

  useEffect(() => {
    if (!checkoutOpen) return;
    setError("");
    setModalStage("form");
    setActiveOrder(null);
    setReceiptFile(null);
    setReceiptPreviewUrl("");
    setNewAddress((prev) => ({
      ...prev,
      recipient: prev.recipient || user?.name || "",
    }));
  }, [checkoutOpen, user?.name]);

  useEffect(() => {
    if (!receiptFile) {
      setReceiptPreviewUrl("");
      return undefined;
    }
    if (receiptFile.type?.startsWith("image/")) {
      const url = URL.createObjectURL(receiptFile);
      setReceiptPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setReceiptPreviewUrl("");
    return undefined;
  }, [receiptFile]);

  useEffect(() => {
    let active = true;
    async function loadAddresses() {
      if (!checkoutOpen || !user?.id) return;
      setAddressesLoading(true);
      try {
        const list = await fetchSavedAddresses(authToken, user.id);
        if (!active) return;
        setAddresses(list);
        if (list.length > 0) {
          const def = list.find((a) => a.is_default) || list[0];
          setSelectedAddressId(String(def.id));
          setUseNewAddress(false);
        } else {
          setUseNewAddress(true);
        }
      } catch {
        if (active) { setUseNewAddress(true); setError("Unable to load saved addresses. You may enter a new address."); }
      } finally {
        if (active) setAddressesLoading(false);
      }
    }
    loadAddresses();
    return () => {
      active = false;
    };
  }, [checkoutOpen, user?.id, authToken]);

  const districtOptions = useMemo(() => {
    const list = CAMBODIA_LOCATIONS[newAddress.province_city] || [];
    return list.map((d) => ({ label: d, value: d }));
  }, [newAddress.province_city]);

  const liveAddressPreview = useMemo(
    () => formatAddressLine(newAddress),
    [newAddress]
  );

  function handleProvinceChange(nextProvince) {
    const districts = CAMBODIA_LOCATIONS[nextProvince] || [];
    setNewAddress((prev) => ({
      ...prev,
      province_city: nextProvince,
      district_khan: districts.includes(prev.district_khan)
        ? prev.district_khan
        : "",
    }));
  }

  async function resolveAddress() {
    if (!useNewAddress && selectedAddressId) {
      return addresses.find((a) => String(a.id) === String(selectedAddressId));
    }
    if (!newAddress.recipient.trim() || !newAddress.phone.trim()) {
      throw new Error("Please enter recipient name and phone number.");
    }
    if (!newAddress.province_city?.trim()) {
      throw new Error("Please select or enter a province / city.");
    }
    if (!newAddress.district_khan.trim() || !newAddress.postal_code.trim() || !newAddress.house_number.trim()) {
      throw new Error("Please enter district, house / street and postal code.");
    }
    const created = await createSavedAddress(newAddress, authToken, user?.id);
    setAddresses((prev) => [created, ...prev]);
    setSelectedAddressId(String(created.id));
    setUseNewAddress(false);
    return created;
  }

  function openCheckout() {
    if (isBlocked || !canCheckout) return;
    if (!user || !authToken) {
      navigate("/shop/login", { state: { redirectTo: "/shop/cart" } });
      return;
    }
    setCheckoutOpen(true);
  }

  async function handlePlaceOrder(e) {
    e.preventDefault();
    if (isBlocked || submissionLock.current || activeOrder || !canCheckout || addressesLoading || !authToken) return;
    submissionLock.current = true;
    setError("");
    setSubmitting(true);
    try {
      const address = await resolveAddress();
      if (!address) throw new Error("Please select a delivery address.");
      const order = await createOrderApi({ address, paymentMethod }, authToken);
      setActiveOrder(order);
      clearCartLocal();
      setNow(Date.now());
      setModalStage(order.payment_method === "khqr" ? "khqr_payment" : "confirmed");
    } catch (err) {
      setError(err.message || "Failed to place order. Check My Orders before retrying.");
    } finally {
      submissionLock.current = false;
      setSubmitting(false);
    }
  }

  async function handleConfirmKhqrPayment() {
    if (isBlocked || submissionLock.current || !activeOrder || !receiptFile || expired) return;
    submissionLock.current = true;
    setError("");
    setSubmitting(true);
    try {
      const order = await uploadKhqrReceiptApi(activeOrder.id, receiptFile, authToken);
      setActiveOrder({ ...order, receipt_name: receiptFile.name });
      setModalStage("confirmed");
    } catch (err) {
      setError(err.message || "Could not submit receipt.");
    } finally {
      submissionLock.current = false;
      setSubmitting(false);
    }
  }

  if (isBlocked) {
    return (
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "32px 24px" }}>
        <Alert type="info" showIcon message="Customer account required"
          description="You are signed in with a non-customer account. Please switch to a customer account to make purchases." />
        <div style={{ display: "flex", gap: 12, marginTop: 20, flexWrap: "wrap" }}>
          <Button disabled={switchingAccount} onClick={() => navigate("/shop/products")}>Continue Browsing</Button>
          <Button type="primary" loading={switchingAccount} onClick={async () => {
            if (switchingAccount) return;
            setSwitchingAccount(true);
            await onLogout();
            navigate("/shop/login", { state: { redirectTo: "/shop/cart" } });
          }}>Switch Account</Button>
        </div>
      </div>
    );
  }

  const modalTitle =
    modalStage === "khqr_payment"
      ? "Pay via ABA KHQR First"
      : modalStage === "confirmed"
      ? "Order Submitted — Order Details"
      : "Checkout";

  return (
    <div style={{ maxWidth: 1140, margin: "0 auto", padding: "32px 24px" }}>
      <h1 style={{ margin: "0 0 24px", fontSize: 32, fontWeight: 700 }}>
        Shopping Cart
      </h1>

      {(loading || merging) && <Alert type="info" showIcon message="Synchronizing cart..." />}
      {mergeError && <Alert type="error" showIcon message={mergeError} action={<Button onClick={retryMerge} loading={merging}>Retry</Button>} />}
      {hasUnavailableItems && <Alert type="warning" showIcon message="Remove unavailable items or reduce quantities before checkout." />}
      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            items.length > 0 ? "minmax(0, 2fr) minmax(300px, 1fr)" : "1fr",
          gap: 32,
          alignItems: "start",
        }}
      >
        <div>
          {items.length === 0 ? (
            <div
              style={{
                background: "#fff",
                border: "1px solid #e5e7eb",
                borderRadius: 16,
                padding: 40,
                textAlign: "center",
              }}
            >
              <p style={{ color: "#6b7280", marginBottom: 16 }}>
                Your shopping cart is empty.
              </p>
              <Button onClick={() => navigate("/shop/products")}>
                Continue Shopping
              </Button>
            </div>
          ) : (
            <div
              style={{
                background: "#fff",
                border: "1px solid #e5e7eb",
                borderRadius: 16,
                padding: 24,
              }}
            >
              {items.map((item, idx) => {
                const id = item.productId;
                const unitPrice = Number(item.price || 0);
                const qty = Number(item.quantity || 1);
                const lineTotal = unitPrice * qty;

                return (
                  <div
                    key={id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 16,
                      padding: "18px 0",
                      borderTop: idx === 0 ? "none" : "1px solid #e5e7eb",
                      flexWrap: "wrap",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 16,
                        minWidth: 200,
                        flex: 1,
                      }}
                    >
                      <img
                        src={item.image || "/image/placeholder.png"}
                        alt={item.name}
                        style={{
                          width: 68,
                          height: 68,
                          objectFit: "cover",
                          borderRadius: 10,
                          border: "1px solid #f3f4f6",
                          flexShrink: 0,
                        }}
                      />
                      <div>
                        <div
                          style={{
                            fontWeight: 700,
                            fontSize: 14,
                            textTransform: "uppercase",
                          }}
                        >
                          {item.name}
                        </div>
                        <div style={{ fontSize: 12, color: "#6b7280" }}>
                          {item.description || ""}
                          {!item.canCheckout && <Tag color="red">{item.availabilityStatus?.replaceAll("_", " ")}</Tag>}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 14,
                      }}
                    >
                      <span style={{ fontSize: 14, color: "#374151" }}>
                        ${unitPrice.toFixed(2)}
                      </span>

                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          border: "1px solid #d1d5db",
                          borderRadius: 8,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => updateQuantity(id, qty - 1)}
                          disabled={qty <= 1 || updating || submitting}
                          style={{
                            minHeight: 34,
                            padding: "4px 10px",
                            background: "transparent",
                            color: "#374151",
                          }}
                        >
                          −
                        </button>
                        <span
                          style={{
                            padding: "0 10px",
                            fontSize: 14,
                            fontWeight: 600,
                          }}
                        >
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(id, qty + 1)}
                          disabled={updating || submitting || qty >= item.stock || !item.canCheckout}
                          style={{
                            minHeight: 34,
                            padding: "4px 10px",
                            background: "transparent",
                            color: "#374151",
                          }}
                        >
                          +
                        </button>
                      </div>

                      <span
                        style={{
                          minWidth: 64,
                          textAlign: "right",
                          fontWeight: 700,
                          fontSize: 14,
                        }}
                      >
                        ${lineTotal.toFixed(2)}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeItem(id)}
                         disabled={updating || submitting}
                        style={{
                          minHeight: 36,
                          padding: "6px 12px",
                          background: "#e11d48",
                          color: "#fff",
                          borderRadius: 8,
                          fontSize: 13,
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}

              <div style={{ marginTop: 20 }}>
                <Button onClick={() => navigate("/shop/products")}>
                  Continue Shopping
                </Button>
              </div>
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div
            style={{
              background: "#ecfdf5",
              border: "1px solid #a7f3d0",
              borderRadius: 16,
              padding: 24,
            }}
          >
            <h2
              style={{
                margin: "0 0 16px",
                fontSize: 18,
                fontWeight: 700,
                color: "#064e3b",
              }}
            >
              Order Summary
            </h2>

            <div style={{ display: "grid", gap: 10, fontSize: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Subtotal</span>
                <strong>${Number(subtotal).toFixed(2)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Delivery Fee</span>
                <strong>${Number(deliveryFee).toFixed(2)}</strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderTop: "1px solid #a7f3d0",
                  paddingTop: 12,
                  fontSize: 16,
                  fontWeight: 700,
                  color: "#064e3b",
                }}
              >
                <span>Total</span>
                <span>${Number(total).toFixed(2)}</span>
              </div>
            </div>

            <div
              style={{
                marginTop: 16,
                padding: "10px 12px",
                borderRadius: 10,
                background: "#d1fae5",
                color: "#065f46",
                fontSize: 12,
              }}
            >
              Fixed ${Number(deliveryFee).toFixed(2)} delivery per order · COD or
              KHQR accepted
            </div>

            <button
              type="button"
              onClick={openCheckout}
              disabled={!canCheckout || submitting}
              style={{
                width: "100%",
                marginTop: 16,
                padding: "12px 16px",
                background: "#16a34a",
                color: "#fff",
                borderRadius: 10,
                fontSize: 14,
              }}
            >
              Proceed to Checkout
            </button>

            <div
              style={{
                marginTop: 10,
                textAlign: "center",
                fontSize: 11,
                color: "#047857",
              }}
            >
              Secure checkout · Payment status tracked separately
            </div>
          </div>
        )}
      </div>

      {/* POPUP MODAL: Address, Payment Method, KHQR Gate & Order Review */}
      <Modal
        title={modalTitle}
        open={checkoutOpen}
        closable={!submitting}
        maskClosable={false}
        keyboard={!submitting}
        onCancel={() => {
          if (submissionLock.current) return;
          setCheckoutOpen(false);
          setError("");
        }}
        footer={null}
        width={640}
        destroyOnClose
      >
        {modalStage === "form" && (
          <form
            onSubmit={handlePlaceOrder}
            style={{ display: "grid", gap: 18, marginTop: 12 }}
          >
            <div
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 12,
                padding: 16,
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: 10 }}>
                1. Delivery Address
              </div>

              <div style={{ display: "grid", gap: 10 }}>
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                      border:
                        !useNewAddress &&
                        String(selectedAddressId) === String(addr.id)
                          ? "1.5px solid #d77b94"
                          : "1px solid #e5e7eb",
                      background:
                        !useNewAddress &&
                        String(selectedAddressId) === String(addr.id)
                          ? "#fceff3"
                          : "#fff",
                      borderRadius: 10,
                      padding: 12,
                      cursor: "pointer",
                      fontWeight: 400,
                    }}
                  >
                    <input
                      type="radio"
                      name="deliveryAddress"
                      checked={
                        !useNewAddress &&
                        String(selectedAddressId) === String(addr.id)
                      }
                      onChange={() => {
                        setUseNewAddress(false);
                        setSelectedAddressId(String(addr.id));
                      }}
                    />
                    <div>
                      <strong>{addr.recipient}</strong> ({addr.phone}) —{" "}
                      {formatAddressLine(addr)}
                      {addr.is_default && (
                        <Tag color="pink" style={{ marginLeft: 8 }}>
                          Default
                        </Tag>
                      )}
                    </div>
                  </label>
                ))}

                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    cursor: "pointer",
                    fontWeight: 600,
                    marginTop: 4,
                  }}
                >
                  <input
                    type="radio"
                    name="deliveryAddress"
                    checked={useNewAddress}
                    onChange={() => setUseNewAddress(true)}
                  />
                  <span>Use a new address</span>
                </label>

                {useNewAddress && (
                  <div
                    style={{
                      background: "#fafafa",
                      border: "1px solid #e5e7eb",
                      borderRadius: 12,
                      padding: 14,
                      display: "grid",
                      gap: 12,
                      marginTop: 4,
                    }}
                  >
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fit, minmax(210px, 1fr))",
                        gap: 10,
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            marginBottom: 4,
                            color: "#374151",
                          }}
                        >
                          Recipient Name *
                        </div>
                        <Input
                          placeholder="e.g. Chin Rothsophea"
                          value={newAddress.recipient}
                          onChange={(e) =>
                            setNewAddress({
                              ...newAddress,
                              recipient: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            marginBottom: 4,
                            color: "#374151",
                          }}
                        >
                          Phone Number *
                        </div>
                        <Input
                          placeholder="e.g. 012 345 678"
                          value={newAddress.phone}
                          onChange={(e) =>
                            setNewAddress({
                              ...newAddress,
                              phone: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            marginBottom: 4,
                            color: "#374151",
                          }}
                        >
                          Province / City *
                        </div>
                        <Select
                          showSearch
                          style={{ width: "100%" }}
                          options={PROVINCE_OPTIONS}
                          value={newAddress.province_city}
                          onChange={handleProvinceChange}
                          placeholder="Select province / city"
                        />
                      </div>

                      <div>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            marginBottom: 4,
                            color: "#374151",
                          }}
                        >
                          District / Khan *
                        </div>
                        {districtOptions.length > 0 ? (
                          <Select
                            allowClear
                            showSearch
                            style={{ width: "100%" }}
                            options={districtOptions}
                            value={newAddress.district_khan || undefined}
                            onChange={(val) =>
                              setNewAddress({
                                ...newAddress,
                                district_khan: val || "",
                              })
                            }
                            placeholder="Select district / khan"
                          />
                        ) : (
                          <Input
                            placeholder="District / Khan"
                            value={newAddress.district_khan}
                            onChange={(e) =>
                              setNewAddress({
                                ...newAddress,
                                district_khan: e.target.value,
                              })
                            }
                          />
                        )}
                      </div>

                      <div>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            marginBottom: 4,
                            color: "#374151",
                          }}
                        >
                          Commune / Sangkat
                        </div>
                        <Input
                          placeholder="e.g. Boeng Keng Kang 1"
                          value={newAddress.commune_sangkat}
                          onChange={(e) =>
                            setNewAddress({
                              ...newAddress,
                              commune_sangkat: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            marginBottom: 4,
                            color: "#374151",
                          }}
                        >
                          House / Street *
                        </div>
                        <Input
                          placeholder="e.g. #18B, Street 240"
                          value={newAddress.house_number}
                          onChange={(e) =>
                            setNewAddress({
                              ...newAddress,
                              house_number: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="postal-code">Postal Code *</label>
                      <Input id="postal-code" maxLength={20} value={newAddress.postal_code} onChange={(e) => setNewAddress(prev => ({...prev, postal_code: e.target.value}))} />
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        paddingTop: 4,
                        flexWrap: "wrap",
                      }}
                    >
                      <span style={{ fontSize: 12, color: "#4b5563" }}>
                        Preview:{" "}
                        <strong>
                          {liveAddressPreview || "Enter address fields above"}
                        </strong>
                      </span>

                      <label
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 8,
                          fontSize: 12,
                          fontWeight: 500,
                          cursor: "pointer",
                        }}
                      >
                        <Switch
                          size="small"
                          checked={newAddress.is_default}
                          onChange={(checked) =>
                            setNewAddress({ ...newAddress, is_default: checked })
                          }
                        />
                        <span>Save as default</span>
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 12,
                padding: 16,
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: 10 }}>
                2. Payment Method
              </div>

              <Radio.Group
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                style={{ display: "grid", gap: 10 }}
              >
                <Radio value="cod">
                  <strong>Cash on Delivery (COD)</strong> — Paid to driver at
                  handover; no separate verification needed.
                </Radio>
                <Radio value="khqr">
                  <strong>KHQR</strong> — Pay via KHQR first &amp; upload
                  receipt for admin verification.
                </Radio>
              </Radio.Group>
            </div>

            {error && <Alert type="error" message={error} showIcon />}

            <div>
              <button
                type="submit"
                disabled={submitting || !canCheckout || addressesLoading}
                style={{
                  background: "#16a34a",
                  color: "#fff",
                  borderRadius: 10,
                  padding: "10px 20px",
                }}
              >
                {submitting
                  ? "Processing..."
                  : `Place Order ($${Number(total).toFixed(2)})`}
              </button>
            </div>
          </form>
        )}

        {modalStage === "khqr_payment" && activeOrder && (
          <div style={{ display: "grid", gap: 16, marginTop: 12 }}>
            <Alert
              type="warning"
              showIcon
              message="Pending Payment — Pay via ABA KHQR First"
              description={`Order ${activeOrder.reference} is not confirmed yet. Pay $${Number(
                activeOrder.total
              ).toFixed(2)} first, then upload your receipt for admin verification.`}
            />

            <Alert type={expired ? "error" : "info"} showIcon message={expired ? "Payment window expired. Do not send payment." : `Pay before ${new Date(activeOrder.expires_at).toLocaleString()}`} />
            <div
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 12,
                padding: 16,
                display: "grid",
                gap: 12,
              }}
            >
              <div style={{ textAlign: "center" }}>
                <img
                  src="/image/aba-khqr.jpg"
                  alt="ABA KHQR - ROTHSOPHEA CHIN"
                  style={{
                    maxHeight: 360,
                    width: "auto",
                    borderRadius: 10,
                    border: "1px solid #e5e7eb",
                  }}
                />
              </div>

              <div style={{ display: "grid", gap: 6, fontSize: 13 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Account Name:</span>
                  <strong>ROTHSOPHEA CHIN</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>ABA USD Account:</span>
                  <strong>007 794 765</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>ABA KHR Account:</span>
                  <strong>007 794 766</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Order Reference:</span>
                  <strong>{activeOrder.reference}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Amount Due:</span>
                  <strong style={{ color: "#15803d" }}>
                    ${Number(activeOrder.total).toFixed(2)}
                  </strong>
                </div>
              </div>

              <div>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    marginBottom: 6,
                  }}
                >
                  Upload KHQR Payment Receipt (required)
                </div>
                <Upload
                  accept="image/jpeg,image/png,image/webp"
                  disabled={submitting || expired}
                  beforeUpload={(file) => {
                    setError("");
                    setReceiptFile(file);
                    return false;
                  }}
                  onRemove={() => setReceiptFile(null)}
                  maxCount={1}
                >
                  <Button icon={<UploadOutlined />}>Select Receipt</Button>
                </Upload>

                {receiptPreviewUrl && (
                  <div style={{ marginTop: 10 }}>
                    <img
                      src={receiptPreviewUrl}
                      alt="Uploaded KHQR receipt preview"
                      style={{
                        maxHeight: 160,
                        borderRadius: 8,
                        border: "1px solid #d1d5db",
                      }}
                    />
                  </div>
                )}
              </div>
            </div>

            {error && <Alert type="error" message={error} showIcon />}

            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <Button
                disabled={submitting}
                onClick={() => { setCheckoutOpen(false); navigate("/shop/orders"); }}
              >
                My Orders
              </Button>
              <button
                type="button"
                disabled={submitting || !receiptFile || expired}
                onClick={handleConfirmKhqrPayment}
                style={{
                  background: "#16a34a",
                  color: "#fff",
                  borderRadius: 10,
                  padding: "10px 20px",
                  opacity: submitting || !receiptFile ? 0.5 : 1,
                }}
              >
                {submitting
                  ? "Submitting..."
                  : "Submit Payment Receipt"}
              </button>
            </div>
          </div>
        )}

        {modalStage === "confirmed" && activeOrder && (
          <div style={{ display: "grid", gap: 16, marginTop: 12 }}>
            <Alert
              type="success"
              showIcon
              message={activeOrder.payment_method === "khqr" ? "Receipt submitted — awaiting verification" : "Order placed — awaiting confirmation"}
              description={`Reference: ${activeOrder.reference} · Total: $${Number(
                activeOrder.total
              ).toFixed(2)}`}
            />

            <div
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 12,
                padding: 16,
                background: "#fafafa",
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 10 }}>
                Order Detail Review
              </div>

              <Descriptions
                column={1}
                size="small"
                bordered
                items={[
                  {
                    key: "reference",
                    label: "Order Reference",
                    children: <strong>{activeOrder.reference}</strong>,
                  },
                  {
                    key: "payment",
                    label: "Payment Method & Status",
                    children: (
                      <span>
                        {activeOrder.payment_method === "khqr"
                          ? "ABA KHQR"
                          : "Cash on Delivery (COD)"}{" "}
                        <Tag
                          color={
                            activeOrder.payment_method === "khqr"
                              ? "gold"
                              : "green"
                          }
                        >
                          {activeOrder.payment_method === "khqr"
                            ? activeOrder.payment_submitted_at ? "Pending Verification" : activeOrder.payment_status
                            : "Pay on Delivery"}
                        </Tag>
                      </span>
                    ),
                  },
                  ...(activeOrder.receipt_name
                    ? [
                        {
                          key: "receipt",
                          label: "Uploaded Receipt",
                          children: activeOrder.receipt_name,
                        },
                      ]
                    : []),
                  {
                    key: "address",
                    label: "Delivery Address",
                    children: activeOrder.address ? (
                      <div>
                        <strong>{activeOrder.address.recipient}</strong> (
                        {activeOrder.address.phone})
                        <div style={{ color: "#4b5563", fontSize: 12 }}>
                          {formatAddressLine(activeOrder.address)}
                        </div>
                      </div>
                    ) : (
                      "—"
                    ),
                  },
                ]}
              />

              <Divider style={{ margin: "14px 0" }} />

              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8 }}>
                Items Ordered
              </div>

              <div style={{ display: "grid", gap: 8, fontSize: 13 }}>
                {(activeOrder.items || []).map((line, i) => {
                  const qty = Number(line.quantity || 1);
                  const price = Number(line.price || 0);
                  return (
                    <div
                      key={line.productId || i}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <span>
                        {line.name} <strong>× {qty}</strong>
                      </span>
                      <span>${(price * qty).toFixed(2)}</span>
                    </div>
                  );
                })}
              </div>

              <Divider style={{ margin: "12px 0" }} />

              <div style={{ display: "grid", gap: 6, fontSize: 13 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Subtotal</span>
                  <span>
                    ${Number(activeOrder.subtotal ?? subtotal).toFixed(2)}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Delivery Fee</span>
                  <span>
                    ${Number(activeOrder.delivery_fee ?? deliveryFee).toFixed(2)}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 15,
                    fontWeight: 700,
                    paddingTop: 4,
                  }}
                >
                  <span>Total Paid / Due</span>
                  <span style={{ color: "#15803d" }}>
                    ${Number(activeOrder.total).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ textAlign: "right" }}>
              <Button style={{ marginRight: 8 }} onClick={() => { setCheckoutOpen(false); navigate("/shop/orders"); }}>My Orders</Button>
              <Button
                type="primary"
                onClick={() => {
                  setCheckoutOpen(false);
                  setError("");
                }}
              >
                Done
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}