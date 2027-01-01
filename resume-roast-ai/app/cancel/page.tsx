import BrandHeader from "@/components/BrandHeader";
import Link from "next/link";
import { ArrowLeft, CreditCard } from "lucide-react";

export default function CancelPage() {
  return (
    <main className="flex min-h-screen flex-col bg-[#F5F8FC]">
      <BrandHeader />
      <div className="mx-auto my-auto w-full max-w-2xl rounded-3xl border border-[#D7E3F0] bg-white p-8 text-center shadow-xl sm:p-10">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#2878D0]/10">
          <CreditCard className="h-10 w-10 text-[#2878D0]" />
        </div>

        <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#2878D0]">
          Payment incomplete
        </p>

        <h1 className="mt-4 text-4xl font-black text-white">
          Your payment was not completed
        </h1>

        <p className="mt-5 text-lg text-zinc-400">
          Your OffernHire plan has not been upgraded.
        </p>

        <p className="mt-2 leading-7 text-zinc-500">
          You can continue using the Free plan or return to pricing
          when you are ready to activate OffernHire Pro. Check your
          payment account separately if you are unsure whether a
          transaction was processed.
        </p>

        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/#pricing"
            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#2878D0] px-8 py-3 font-bold text-white transition hover:bg-[#1f66b5]"
          >
            Return to Pricing
          </Link>

          <Link
            href="/dashboard"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-zinc-700 px-8 py-3 font-bold text-white transition hover:border-zinc-500"
          >
            <ArrowLeft className="h-4 w-4" />
            Continue with Free
          </Link>
        </div>
      </div>
    </main>
  );
}