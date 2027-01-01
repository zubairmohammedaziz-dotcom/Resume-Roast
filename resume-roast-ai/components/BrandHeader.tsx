import Image from "next/image";
import Link from "next/link";

export default function BrandHeader() {
  return (
    <header className="offernhire-brand-header w-full border-b border-slate-200 bg-[#142B4E]">
      <div className="mx-auto flex min-h-[104px] max-w-7xl items-center justify-center px-4 py-4 sm:min-h-[132px]">
        <Link href="/" aria-label="OffernHire home" className="inline-flex">
          <Image
            src="/branding/offernhire-logo-skyblue.svg"
            alt="OffernHire — From Resume to Offer Letter, Your Career Copilot"
            width={420}
            height={140}
            priority
            className="h-auto w-[min(72vw,420px)] object-contain"
          />
        </Link>
      </div>
    </header>
  );
}
