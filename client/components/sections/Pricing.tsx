"use client";
import { useReducedMotionPreference as useReducedMotion } from "@/components/landing/useReducedMotionPreference";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ArrowUpRight, Info } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip";
import { toast } from "sonner";
import SectionHeading from "@/components/landing/SectionHeading";
import Reveal from "@/components/landing/Reveal";
import { RazorpayCheckoutButton } from "@/components/payment/RazorpayCheckoutButton";
import { apiFetch } from "@/lib/api";
import { pricing } from "@/lib/mock-data";
type BillingPeriod = "monthly" | "yearly";
type PayablePlan = "PLUS" | "PRO";

type PricingResponse = {
  currency: string;
  plans: Record<PayablePlan, Record<BillingPeriod, number>>;
};

const CURRENCY_SYMBOLS: Record<string, string> = {
  INR: "₹",
  USD: "$",
  EUR: "€",
  GBP: "£",
};

function formatAmount(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

function planKey(name: string): PayablePlan | null {
  if (name === "Plus") return "PLUS";
  if (name === "Pro") return "PRO";
  return null;
}

export default function Pricing() {
  const [billing, setBilling] = useState<BillingPeriod>("monthly");
  const [serverPricing, setServerPricing] = useState<PricingResponse | null>(
    null,
  );
  const reduce = useReducedMotion();

  useEffect(() => {
    let active = true;
    apiFetch<PricingResponse>("/api/pricing")
      .then((data) => {
        if (active) setServerPricing(data);
      })
      .catch(() => {
        // Keep the local fallback prices if the API is unreachable.
      });
    return () => {
      active = false;
    };
  }, []);

  const currencySymbol =
    CURRENCY_SYMBOLS[serverPricing?.currency ?? "INR"] ??
    serverPricing?.currency ??
    "₹";

  function priceFor(name: string, period: BillingPeriod) {
    const key = planKey(name);
    const serverAmount = key ? serverPricing?.plans[key]?.[period] : undefined;

    if (serverAmount !== undefined) {
      const total = serverAmount / 100;
      return {
        monthly: period === "yearly" ? total / 12 : total,
        total: period === "yearly" ? total : null,
      };
    }

    const plan = pricing.find((p) => p.name === name);
    const monthly = plan
      ? period === "yearly"
        ? plan.yearly
        : plan.monthly
      : 0;
    return {
      monthly,
      total: period === "yearly" ? monthly * 12 : null,
    };
  }

  function yearlySavings(name: string) {
    const key = planKey(name);
    const serverAmount = key ? serverPricing?.plans[key] : undefined;

    let monthly: number;
    let yearly: number;

    if (serverAmount) {
      monthly = serverAmount.monthly;
      yearly = serverAmount.yearly;
    } else {
      const plan = pricing.find((p) => p.name === name);
      if (!plan || plan.monthly === 0) return 0;
      monthly = plan.monthly * 100;
      yearly = plan.yearly * 12 * 100;
    }

    if (monthly <= 0 || yearly <= 0) return 0;
    return Math.max(0, Math.round((1 - yearly / (monthly * 12)) * 100));
  }

  const maxYearlySavings = Math.max(
    yearlySavings("Plus"),
    yearlySavings("Pro"),
  );

  return (
    <section id="pricing" className="section-space">
      <div className="container-page">
        <SectionHeading
          eyebrow="ROOM FOR YOUR NEXT BIG IDEA"
          title={
            <>
              A small investment.
              <br />A lot more{" "}
              <span className="serif text-primary">possibility.</span>
            </>
          }
          description="Start with a little curiosity. Choose more room when you need it."
        />
        <div className="flex justify-center mb-12">
          <ToggleGroup
            value={[billing]}
            onValueChange={(v) => {
              if (v[0] === "monthly" || v[0] === "yearly") setBilling(v[0]);
            }}
            className="relative rounded-full border border-border bg-card p-1 gap-0"
            aria-label="Billing period"
          >
            {["monthly", "yearly"].map((v) => (
              <ToggleGroupItem
                key={v}
                value={v}
                className="relative rounded-full h-8 text-[11px] px-5 data-pressed:bg-transparent"
              >
                <span className="relative z-1 flex items-center gap-2">
                  {v === "monthly" ? "Monthly" : "Yearly"}
                  {v === "yearly" && maxYearlySavings > 0 && (
                    <span className="text-[8px] text-primary">
                      Save ~{maxYearlySavings}%
                    </span>
                  )}
                </span>
                {billing === v && (
                  <motion.span
                    layoutId="pricing-pill"
                    className="absolute inset-0 rounded-full bg-secondary border border-primary/15"
                  />
                )}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="grid md:grid-cols-3 gap-5 max-w-5xl mx-auto">
          {pricing.map((p, i) => {
            const price = priceFor(p.name, billing);
            return (
              <Reveal key={p.name} delay={i * 0.08}>
                <div className="relative h-full rounded-2xl p-px overflow-hidden">
                  {i === 1 && (
                    <>
                      <div className="absolute inset-0 rounded-2xl border border-primary/60" />
                    </>
                  )}
                  <Card
                    className={
                      "relative h-full p-7 gap-0 rounded-2xl border " +
                      (i === 1
                        ? "border-primary/40 bg-primary/5"
                        : "border-border bg-card")
                    }
                  >
                    <div className="flex justify-between items-center">
                      <h3 className="text-base font-semibold">{p.name}</h3>
                      {i === 1 && (
                        <Badge className="bg-primary/15 text-primary border border-primary/20 text-[8px] h-5">
                          MOST POPULAR
                        </Badge>
                      )}
                    </div>
                    <p className="text-[13px] text-muted-foreground mt-3 leading-relaxed min-h-10">
                      {p.description}
                    </p>
                    <div className="flex items-end gap-1 mt-6 mb-2">
                      <span className="text-4xl font-medium tracking-tight">
                        {currencySymbol}
                      </span>
                      <AnimatePresence mode="wait">
                        <motion.span
                          key={billing}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="text-5xl font-medium tracking-tight tabular-nums"
                        >
                          {formatAmount(price.monthly)}
                        </motion.span>
                      </AnimatePresence>
                      <span className="text-[10px] text-muted-foreground ml-1 mb-1.5">
                        / month
                      </span>
                    </div>
                    <p className="text-[9px] text-muted-foreground min-h-5">
                      {p.monthly === 0
                        ? "Free, for as long as you need."
                        : price.total !== null
                          ? currencySymbol +
                            formatAmount(price.total) +
                            " billed annually"
                          : "Billed monthly"}
                    </p>
                    <Separator className="my-6" />
                    <ul className="space-y-3">
                      {p.limits.map((limit, n) => (
                        <li
                          key={limit}
                          className="flex items-center gap-2.5 text-xs"
                        >
                          <Check className="size-3.5 text-primary shrink-0" />
                          {limit}
                          <Tooltip>
                            <TooltipTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon-xs"
                                  aria-label={"Details for " + limit}
                                  className="ml-auto size-4 text-muted-foreground"
                                />
                              }
                            >
                              <Info className="size-3" />
                            </TooltipTrigger>
                            <TooltipContent>
                              {n === 0
                                ? "Source limits are illustrative in this demo."
                                : "Enforced by the API for signed-in accounts."}
                            </TooltipContent>
                          </Tooltip>
                        </li>
                      ))}
                    </ul>
                    <Separator className="my-6" />
                    <ul className="space-y-3 mb-7">
                      {p.features.map((f) => (
                        <li
                          key={f}
                          className="text-xs text-muted-foreground flex gap-2.5 items-center"
                        >
                          <Check className="size-3 text-muted-foreground/60" />
                          {f}
                        </li>
                      ))}
                    </ul>
                    {p.monthly === 0 ? (
                      <Button
                        onClick={() => {
                          toast.info(
                            "The Free plan is available when you create an account.",
                          );
                          document
                            .getElementById("playground")
                            ?.scrollIntoView({
                              behavior: reduce ? "instant" : "smooth",
                            });
                        }}
                        className="w-full mt-auto h-10 text-xs bg-secondary text-foreground border border-border hover:bg-accent"
                      >
                        {p.cta}
                        <ArrowUpRight className="size-3.5" />
                      </Button>
                    ) : (
                      <RazorpayCheckoutButton
                        plan={p.name === "Plus" ? "PLUS" : "PRO"}
                        billing={billing}
                        className={
                          "w-full mt-auto h-10 text-xs " +
                          (i === 1
                            ? "gradient-button"
                            : "bg-secondary text-foreground border border-border hover:bg-accent")
                        }
                      >
                        {p.cta}
                        <ArrowUpRight className="size-3.5" />
                      </RazorpayCheckoutButton>
                    )}
                  </Card>
                </div>
              </Reveal>
            );
          })}
        </div>
        <p className="mt-6 text-center text-[9px] text-muted-foreground">
          Amounts are in {serverPricing?.currency ?? "INR"}. Payments are
          processed securely by Razorpay in test mode. A successful payment
          upgrades your plan.
        </p>
      </div>
    </section>
  );
}
