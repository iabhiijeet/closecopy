"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { useSession } from "@/lib/auth";
import { PLAN_LABELS, type Plan } from "@/lib/plans";

type BillingPeriod = "monthly" | "yearly";

type CreateOrderResponse = {
  order_id: string;
  amount: number;
  currency: string;
  key?: string;
};

type VerifyPaymentResponse = {
  verified: boolean;
  plan: Plan;
};

type RazorpayPayment = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type RazorpayFailure = {
  error?: {
    description?: string;
    reason?: string;
  };
};

type RazorpayInstance = {
  on: (
    event: "payment.failed",
    handler: (response: RazorpayFailure) => void,
  ) => void;
  open: () => void;
};

type RazorpayConstructor = new (options: {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: { name?: string; email?: string };
  theme?: { color?: string };
  modal?: { ondismiss?: () => void };
  handler: (payment: RazorpayPayment) => void | Promise<void>;
}) => RazorpayInstance;

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadRazorpayScript() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Checkout is only available in a browser"));
  }

  if (window.Razorpay) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Unable to load Razorpay Checkout"));
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

type RazorpayCheckoutButtonProps = {
  plan: Exclude<Plan, "FREE">;
  billing: BillingPeriod;
  children: ReactNode;
  className?: string;
};

export function RazorpayCheckoutButton({
  plan,
  billing,
  children,
  className,
}: RazorpayCheckoutButtonProps) {
  const [loading, setLoading] = useState(false);
  const [scriptLoading, setScriptLoading] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session, isPending } = useSession();

  async function handleClick() {
    if (!session?.user) {
      toast.error("Sign in to upgrade your plan");
      router.push("/login?next=/workspaces");
      return;
    }

    setLoading(true);
    setScriptLoading(true);

    try {
      await loadRazorpayScript();
      setScriptLoading(false);

      const order = await apiFetch<CreateOrderResponse>("/api/create-order", {
        method: "POST",
        body: JSON.stringify({ plan, billing }),
      });

      const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? order.key;
      if (!key || !window.Razorpay) {
        throw new Error("Razorpay Checkout is not configured");
      }

      let finished = false;
      const razorpay = new window.Razorpay({
        key,
        amount: order.amount,
        currency: order.currency,
        name: "closecopy",
        description: `${PLAN_LABELS[plan]} plan`,
        order_id: order.order_id,
        prefill: {
          name: session.user.name,
          email: session.user.email,
        },
        theme: { color: "#5b4bdb" },
        modal: {
          ondismiss: () => {
            if (finished) return;
            setLoading(false);
            toast.info("Payment cancelled");
          },
        },
        handler: async (payment) => {
          finished = true;
          try {
            await apiFetch<VerifyPaymentResponse>("/api/verify-payment", {
              method: "POST",
              body: JSON.stringify({
                plan,
                billing,
                razorpay_payment_id: payment.razorpay_payment_id,
                razorpay_order_id: payment.razorpay_order_id,
                razorpay_signature: payment.razorpay_signature,
              }),
            });
            await queryClient.invalidateQueries({ queryKey: ["session"] });
            toast.success(`${PLAN_LABELS[plan]} plan activated`);
          } catch (error) {
            toast.error(
              error instanceof Error
                ? error.message
                : "Payment verification failed",
            );
          } finally {
            setLoading(false);
          }
        },
      });

      razorpay.on("payment.failed", (response) => {
        finished = true;
        setLoading(false);
        toast.error(
          response.error?.description ??
            response.error?.reason ??
            "Payment failed",
        );
      });

      razorpay.open();
    } catch (error) {
      setLoading(false);
      setScriptLoading(false);
      toast.error(
        error instanceof Error ? error.message : "Unable to start checkout",
      );
    }
  }

  return (
    <Button
      type="button"
      onClick={handleClick}
      disabled={loading || isPending}
      className={className}
    >
      {scriptLoading ? "Loading checkout…" : children}
    </Button>
  );
}
