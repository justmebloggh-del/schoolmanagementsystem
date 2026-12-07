import type { PaymentProviderCode } from "@/types/database";
import type { PaymentProvider } from "./types";
import { manualProvider } from "./manual";
import { paystackProvider } from "./paystack";
import { flutterwaveProvider } from "./flutterwave";
import { hubtelProvider } from "./hubtel";

const REGISTRY: Record<PaymentProviderCode, PaymentProvider> = {
  manual: manualProvider,
  paystack: paystackProvider,
  flutterwave: flutterwaveProvider,
  hubtel: hubtelProvider,
};

export function getProvider(code: PaymentProviderCode): PaymentProvider {
  return REGISTRY[code];
}

// Adding a new gateway: implement PaymentProvider in this directory, add
// its code to the payment_providers migration + PaymentProviderCode type,
// and register it here. Nothing else in the checkout flow changes.
export function getAllProviders(): PaymentProvider[] {
  return Object.values(REGISTRY);
}
