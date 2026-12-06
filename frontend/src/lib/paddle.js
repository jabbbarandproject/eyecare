import { getPaddleInstance, initializePaddle } from "@paddle/paddle-js";
import { paymentsApi } from "../api/payments.api";

/**
 * Paddle.js is loaded once, from the public config the API serves
 * (GET /payments/config). Card checkout is off when Paddle isn't configured.
 */
let configPromise = null;
let paddlePromise = null;
let activeHandlers = null;

export function getPaddleConfig() {
  if (!configPromise) {
    configPromise = paymentsApi
      .getConfig()
      .then((config) => config?.paddle ?? { enabled: false })
      .catch(() => {
        configPromise = null; // Let the next call retry.
        return { enabled: false };
      });
  }
  return configPromise;
}

async function getPaddle() {
  const config = await getPaddleConfig();
  if (!config.enabled || !config.clientToken) {
    throw new Error("Card payments are not available right now.");
  }

  if (!paddlePromise) {
    paddlePromise = initializePaddle({
      environment: config.environment === "production" ? "production" : "sandbox",
      token: config.clientToken,
      eventCallback(event) {
        if (!activeHandlers) return;
        if (event.name === "checkout.completed") {
          const handlers = activeHandlers;
          activeHandlers = { ...handlers, completed: true };
          handlers.onCompleted?.(event.data);
          getPaddleInstance()?.Checkout.close();
        } else if (event.name === "checkout.closed") {
          const handlers = activeHandlers;
          activeHandlers = null;
          if (!handlers.completed) handlers.onClosed?.();
        }
      },
    }).then((paddle) => {
      if (!paddle) throw new Error("Could not load the payment form.");
      return paddle;
    });
    paddlePromise.catch(() => {
      paddlePromise = null;
    });
  }
  return paddlePromise;
}

/**
 * Opens the Paddle overlay for an existing transaction.
 * onCompleted fires when the payment succeeds; onClosed when the customer
 * closes the overlay without paying.
 */
export async function openPaddleCheckout({ transactionId, email, onCompleted, onClosed }) {
  const paddle = await getPaddle();
  activeHandlers = { onCompleted, onClosed, completed: false };
  paddle.Checkout.open({
    transactionId,
    ...(email ? { customer: { email } } : {}),
    settings: { displayMode: "overlay", theme: "light", variant: "one-page" },
  });
}
