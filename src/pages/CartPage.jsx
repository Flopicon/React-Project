import React, { useState } from "react";
import CartCheckoutModal from "../components/CartCheckoutModal";

export default function CartPage({
  items = [],
  onUpdateQuantity,
  onRemoveItem,
  onContinueShopping,
  onOrderCompleted,
  user,
  token,
}) {
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0
  );
  const deliveryFee = items.length > 0 ? 1 : 0;
  const total = subtotal + deliveryFee;

  function handleProceedToCheckout() {
    if (items.length === 0) return;
    setCheckoutOpen(true);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900">Shopping Cart</h1>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left: Cart Items List */}
        <div className="lg:col-span-2">
          {items.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
              <p className="text-gray-600">Your shopping cart is empty.</p>
              <button
                type="button"
                onClick={onContinueShopping}
                className="mt-4 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-gray-200 bg-white p-6">
              <div className="divide-y divide-gray-200">
                {items.map((item) => {
                  const key = item.id ?? item.productId;
                  const unitPrice = Number(item.price || 0);
                  const qty = Number(item.quantity || 1);
                  const lineTotal = unitPrice * qty;

                  return (
                    <div
                      key={key}
                      className="flex flex-col gap-4 py-5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-4">
                        <img
                          src={item.image || "/image/placeholder.png"}
                          alt={item.name}
                          className="h-16 w-16 rounded-lg border border-gray-100 object-cover"
                        />
                        <div>
                          <h2 className="text-sm font-bold uppercase tracking-wide text-gray-900">
                            {item.name}
                          </h2>
                          {item.description && (
                            <p className="mt-0.5 text-xs text-gray-500">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:justify-end">
                        <span className="text-sm font-medium text-gray-700">
                          ${unitPrice.toFixed(2)}
                        </span>

                        <div className="flex items-center rounded-md border border-gray-300">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity?.(item, Math.max(1, qty - 1))
                            }
                            disabled={qty <= 1}
                            className="px-2.5 py-1 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-40"
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>
                          <span className="px-3 py-1 text-sm font-medium text-gray-900">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity?.(item, qty + 1)}
                            className="px-2.5 py-1 text-sm text-gray-700 hover:bg-gray-100"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>

                        <span className="w-16 text-right text-sm font-semibold text-gray-900">
                          ${lineTotal.toFixed(2)}
                        </span>

                        <button
                          type="button"
                          onClick={() => onRemoveItem?.(item)}
                          className="rounded-md bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 pt-2">
                <button
                  type="button"
                  onClick={onContinueShopping}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-1">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6">
            <h2 className="text-lg font-bold text-emerald-950">
              Order Summary
            </h2>

            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-emerald-900">
                <span>Subtotal</span>
                <span className="font-medium">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-emerald-900">
                <span>Delivery Fee</span>
                <span className="font-medium">${deliveryFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-emerald-200/80 pt-3 text-base font-bold text-emerald-950">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-emerald-200/80 bg-emerald-100/50 px-3.5 py-2.5 text-xs text-emerald-900">
              Fixed ${deliveryFee.toFixed(2)} delivery per order · COD or KHQR
              accepted
            </div>

            <button
              type="button"
              onClick={handleProceedToCheckout}
              disabled={items.length === 0}
              className="mt-4 w-full rounded-lg bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Proceed to Checkout
            </button>

            <p className="mt-2.5 text-center text-[11px] text-emerald-800/80">
              Secure checkout · Payment status tracked separately
            </p>
          </div>
        </div>
      </div>

      {/* Checkout & KHQR Payment Popup */}
      <CartCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        items={items}
        user={user}
        token={token}
        onOrderCompleted={(completedOrder) => {
          onOrderCompleted?.(completedOrder);
        }}
      />
    </div>
  );
}