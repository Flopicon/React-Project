import React, { useEffect, useState } from "react";
import {
  createOrderApi,
  createSavedAddress,
  fetchSavedAddresses,
  uploadKhqrReceiptApi,
} from "../services/cartCheckoutService";

export default function CartCheckoutModal({
  open,
  onClose,
  items = [],
  user,
  token,
  onOrderCompleted,
}) {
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
    is_default: true,
  });

  const [paymentMethod, setPaymentMethod] = useState("cod"); // "cod" | "khqr"
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // "checkout" -> "khqr_payment" (KHQR only) -> "confirmed"
  const [stage, setStage] = useState("checkout");
  const [order, setOrder] = useState(null);
  const [receiptFile, setReceiptFile] = useState(null);

  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0
  );
  const deliveryFee = items.length > 0 ? 1 : 0;
  const total = subtotal + deliveryFee;

  useEffect(() => {
    if (!open) return;
    setError("");
    setStage("checkout");
    setOrder(null);
    setReceiptFile(null);
    setPaymentMethod("cod");
  }, [open]);

  useEffect(() => {
    let active = true;
    async function loadAddresses() {
      if (!open || !user?.id) return;
      try {
        const list = await fetchSavedAddresses(token, user.id);
        if (!active) return;
        setAddresses(list);
        if (list.length > 0) {
          const defaultAddr = list.find((a) => a.is_default) || list[0];
          setSelectedAddressId(String(defaultAddr.id));
          setUseNewAddress(false);
        } else {
          setUseNewAddress(true);
        }
      } catch {
        if (active) setUseNewAddress(true);
      }
    }
    loadAddresses();
    return () => {
      active = false;
    };
  }, [open, user?.id, token]);

  if (!open) return null;

  async function resolveAddress() {
    if (!useNewAddress && selectedAddressId) {
      return addresses.find((a) => String(a.id) === String(selectedAddressId));
    }
    if (!newAddress.recipient.trim() || !newAddress.phone.trim()) {
      throw new Error("Please enter recipient name and phone number.");
    }
    const created = await createSavedAddress(newAddress, token, user?.id);
    setAddresses((prev) => [created, ...prev]);
    setSelectedAddressId(String(created.id));
    setUseNewAddress(false);
    return created;
  }

  async function handleCheckoutSubmit(e) {
    e.preventDefault();
    setError("");

    if (!items.length) {
      setError("Your cart is empty.");
      return;
    }

    setSubmitting(true);
    try {
      const address = await resolveAddress();
      if (!address) {
        throw new Error("Please select or add a delivery address.");
      }

      const createdOrder = await createOrderApi(
        {
          items,
          address,
          paymentMethod,
          userId: user?.id,
        },
        token
      );

      setOrder(createdOrder);

      if (paymentMethod === "khqr") {
        // Gate behind KHQR payment & receipt upload before Order Confirmed
        setStage("khqr_payment");
      } else {
        setStage("confirmed");
        onOrderCompleted?.(createdOrder);
      }
    } catch (err) {
      setError(err.message || "Unable to process checkout.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmKhqrPaid() {
    if (!order) return;
    if (!receiptFile) {
      setError("Please upload your KHQR payment receipt first.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const res = await uploadKhqrReceiptApi(order.id, receiptFile, token);
      const confirmedOrder = {
        ...order,
        payment_status: res.payment_status || "Pending Verification",
        order_status: "confirmed",
      };

      setOrder(confirmedOrder);
      setStage("confirmed");
      onOrderCompleted?.(confirmedOrder);
    } catch (err) {
      setError(err.message || "Could not confirm KHQR payment.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <h2 className="text-lg font-semibold text-gray-900">
            {stage === "checkout" && "Checkout Details"}
            {stage === "khqr_payment" && "Pay with ABA KHQR First"}
            {stage === "confirmed" && "Order Confirmed"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm text-gray-500 hover:bg-gray-100 hover:text-gray-800"
          >
            ✕
          </button>
        </div>

        {/* STAGE 1: Delivery Address & Payment Method */}
        {stage === "checkout" && (
          <form onSubmit={handleCheckoutSubmit} className="mt-4 space-y-5">
            <div className="rounded-xl border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-900">
                1. Delivery Address
              </h3>

              <div className="mt-3 space-y-2.5">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-gray-200 p-3 text-sm"
                  >
                    <input
                      type="radio"
                      name="modalAddress"
                      checked={
                        !useNewAddress &&
                        String(selectedAddressId) === String(addr.id)
                      }
                      onChange={() => {
                        setUseNewAddress(false);
                        setSelectedAddressId(String(addr.id));
                      }}
                      className="mt-1"
                    />
                    <div className="text-gray-800">
                      <span className="font-medium">{addr.recipient}</span> (
                      {addr.phone}) —{" "}
                      {[
                        addr.house_number,
                        addr.commune_sangkat,
                        addr.district_khan,
                        addr.province_city,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                      {addr.is_default && (
                        <span className="ml-2 rounded bg-pink-100 px-2 py-0.5 text-xs text-pink-700">
                          Default
                        </span>
                      )}
                    </div>
                  </label>
                ))}

                <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm text-gray-700">
                  <input
                    type="radio"
                    name="modalAddress"
                    checked={useNewAddress}
                    onChange={() => setUseNewAddress(true)}
                  />
                  <span>Use a new address</span>
                </label>

                {useNewAddress && (
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      placeholder="Recipient Name"
                      value={newAddress.recipient}
                      onChange={(e) =>
                        setNewAddress({
                          ...newAddress,
                          recipient: e.target.value,
                        })
                      }
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Phone Number"
                      value={newAddress.phone}
                      onChange={(e) =>
                        setNewAddress({ ...newAddress, phone: e.target.value })
                      }
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="House / Street"
                      value={newAddress.house_number}
                      onChange={(e) =>
                        setNewAddress({
                          ...newAddress,
                          house_number: e.target.value,
                        })
                      }
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Commune / Sangkat"
                      value={newAddress.commune_sangkat}
                      onChange={(e) =>
                        setNewAddress({
                          ...newAddress,
                          commune_sangkat: e.target.value,
                        })
                      }
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="District / Khan"
                      value={newAddress.district_khan}
                      onChange={(e) =>
                        setNewAddress({
                          ...newAddress,
                          district_khan: e.target.value,
                        })
                      }
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Province / City"
                      value={newAddress.province_city}
                      onChange={(e) =>
                        setNewAddress({
                          ...newAddress,
                          province_city: e.target.value,
                        })
                      }
                      className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-900">
                2. Payment Method
              </h3>

              <div className="mt-3 space-y-2.5 text-sm">
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="radio"
                    name="modalPayment"
                    value="cod"
                    checked={paymentMethod === "cod"}
                    onChange={() => setPaymentMethod("cod")}
                    className="mt-1"
                  />
                  <div>
                    <span className="font-medium text-gray-900">
                      Cash on Delivery (COD)
                    </span>{" "}
                    <span className="text-gray-600">
                      — Paid to driver at handover; no separate verification
                      needed.
                    </span>
                  </div>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="radio"
                    name="modalPayment"
                    value="khqr"
                    checked={paymentMethod === "khqr"}
                    onChange={() => setPaymentMethod("khqr")}
                    className="mt-1"
                  />
                  <div>
                    <span className="font-medium text-gray-900">KHQR</span>{" "}
                    <span className="text-gray-600">
                      — Pay via KHQR first; Order Confirmed appears only after
                      payment.
                    </span>
                  </div>
                </label>
              </div>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {submitting
                  ? "Please wait..."
                  : paymentMethod === "khqr"
                  ? `Continue to KHQR Payment ($${total.toFixed(2)})`
                  : `Place Order ($${total.toFixed(2)})`}
              </button>
            </div>
          </form>
        )}

        {/* STAGE 2 (KHQR ONLY): Must Pay & Upload Receipt Before Order Confirmed */}
        {stage === "khqr_payment" && order && (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              <div className="font-semibold">
                Pay First Before Order Confirmation
              </div>
              <p className="mt-1">
                Order <strong>{order.reference}</strong> is{" "}
                <strong>Unpaid / Pending Payment</strong>. Scan the ABA KHQR
                code and pay <strong>${Number(order.total).toFixed(2)}</strong>{" "}
                first, then upload your receipt below.
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 p-4 text-sm">
              <div className="flex flex-col items-center">
                <img
                  src="/image/aba-khqr.jpg"
                  alt="ABA KHQR - ROTHSOPHEA CHIN"
                  className="max-h-96 w-auto rounded-lg border border-gray-200 object-contain"
                />
              </div>

              <div className="mt-4 space-y-1 border-t border-gray-100 pt-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">Account Name:</span>
                  <span className="font-semibold">ROTHSOPHEA CHIN</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">ABA USD Account:</span>
                  <span className="font-medium">007 794 765</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">ABA KHR Account:</span>
                  <span className="font-medium">007 794 766</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Order Reference:</span>
                  <span className="font-semibold">{order.reference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Amount Due:</span>
                  <span className="font-semibold text-emerald-700">
                    ${Number(order.total).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="mt-3 border-t border-gray-100 pt-3">
                <label className="block text-xs font-medium text-gray-700">
                  Upload KHQR Payment Receipt (required)
                </label>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => {
                    setError("");
                    setReceiptFile(e.target.files?.[0] || null);
                  }}
                  className="mt-1 block w-full text-xs text-gray-600"
                />
              </div>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setStage("checkout")}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Back
              </button>
              <button
                type="button"
                disabled={submitting || !receiptFile}
                onClick={handleConfirmKhqrPaid}
                className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? "Verifying..." : "I Have Paid — Confirm Order"}
              </button>
            </div>
          </div>
        )}

        {/* STAGE 3: Order Confirmed */}
        {stage === "confirmed" && order && (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="text-base font-semibold text-emerald-900">
                Order Confirmed
              </div>
              <p className="mt-1 text-sm text-emerald-800">
                Reference: <strong>{order.reference}</strong> · Total:{" "}
                <strong>${Number(order.total).toFixed(2)}</strong> · Payment:{" "}
                <strong>{order.payment_status || "Cash on Delivery"}</strong>
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-gray-900 px-5 py-2 text-sm font-medium text-white hover:bg-gray-800"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}