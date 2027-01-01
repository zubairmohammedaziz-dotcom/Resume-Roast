import Image from "next/image";
import Link from "next/link";

export default function BrandHeader() {
  return (
    <header className="w-full border-b border-zinc-800 bg-black">
      <div className="mx-auto flex max-w-7xl items-center justify-center px-4 py-3 sm:px-6">
        <Link href="/" aria-label="OffernHire home" className="inline-flex">
          <Image
            src="/branding/offernhire-logo.png"
            alt="OffernHire — From Resume to Offer Letter, Your Career Copilot"
            width={420}
            height={140}
            priority
            className="h-auto w-[190px] object-contain sm:w-[280px] md:w-[320px]"
          />
        </Link>
      </div>
    </header>
  );
}
