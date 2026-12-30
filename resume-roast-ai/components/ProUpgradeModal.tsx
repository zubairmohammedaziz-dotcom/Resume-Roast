"use client";

import { Crown, Sparkles, X } from "lucide-react";

type ProUpgradeModalProps = {
  open: boolean;
  onClose: () => void;
};

export default function ProUpgradeModal({
  open,
  onClose,
}: ProUpgradeModalProps) {
  if (!open) {
    return null;
  }

  function openCheckout() {
    window.dispatchEvent(
      new Event("offernhire-open-pro-checkout")
    );
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#26364B]/60 p-4 backdrop-blur-sm"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="pro-upgrade-title"
        className="relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-3xl border border-[#477DB8]/30 bg-white p-5 shadow-2xl shadow-orange-950/30 sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#477DB8]/15 blur-3xl"
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close upgrade offer"
          className="absolute right-4 top-4 z-10 rounded-full p-2 text-[#617187] transition hover:bg-white/10 hover:text-[#26364B]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="relative">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#477DB8]/25 bg-[#477DB8]/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#35699F]">
            <Sparkles className="h-4 w-4" />
            Your next career advantage
          </div>

          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#477DB8]/15 text-[#477DB8]">
            <Crown className="h-7 w-7" />
          </div>

          <h2
            id="pro-upgrade-title"
            className="text-3xl font-black tracking-tight text-[#26364B] sm:text-4xl"
          >
            Unlock your full career potential.
          </h2>

          <p className="mt-3 text-sm leading-6 text-[#617187] sm:text-base">
            Your free resume analysis is complete. Upgrade to Pro for
            unlimited resume analyses and the tools to make every
            application stronger.
          </p>

          <div className="mt-6 rounded-2xl border border-[#477DB8]/25 bg-[#477DB8]/[0.07] p-5">
            <div className="flex flex-wrap items-end gap-3">
              <span className="text-lg font-semibold text-[#617187] line-through">
                ₹1,299
              </span>
              <span className="text-4xl font-black text-[#26364B]">
                ₹199
              </span>
              <span className="pb-1 text-sm text-[#617187]">
                / month
              </span>
            </div>

            <ul className="mt-5 space-y-2.5 text-sm text-[#26364B]">
              {[
                "Unlimited resume analyses",
                "Unlimited job matches",
                "AI resume tailoring and cover letters",
                "Premium ATS-ready PDF exports",
                "Resume and application history",
              ].map((feature) => (
                <li key={feature} className="flex items-start gap-2">
                  <span className="mt-0.5 text-[#477DB8]">✓</span>
                  {feature}
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={openCheckout}
            className="mt-6 w-full rounded-xl bg-[#477DB8] px-5 py-4 text-sm font-extrabold text-white transition hover:bg-[#35699F] focus:outline-none focus:ring-2 focus:ring-[#477DB8] focus:ring-offset-2 focus:ring-offset-white"
          >
            Upgrade to Pro — ₹199/month
          </button>

          <p className="mt-3 text-center text-xs text-[#617187]">
            Secure checkout powered by Razorpay.
          </p>
        </div>
      </section>
    </div>
  );
}
