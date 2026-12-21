import type { Metadata } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";

import Providers from "./Providers";
import {
  organizationSchema,
  websiteSchema,
  softwareSchema,
} from "./schema";

import "./globals.css";

const GA_MEASUREMENT_ID = "G-1NY8X9F191";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.offernhire.com"),

  title: {
    default: "OffernHire | Your Career Copilot",
    template: "%s | OffernHire",
  },

  description:
    "Analyze resumes, improve ATS scores, tailor resumes, generate cover letters, prepare for interviews and discover relevant jobs with OffernHire.",

  keywords: [
    "AI Resume Checker",
    "ATS Resume Checker",
    "Resume Analyzer",
    "Resume Tailor",
    "Cover Letter Generator",
    "Interview Questions",
    "Career Copilot",
    "Job Search India",
    "Resume Builder",
    "Resume Score",
  ],

  robots: {
    index: true,
    follow: true,
  },

  alternates: {
    canonical: "/",
  },

  openGraph: {
    title: "OffernHire | Your Career Copilot",
    description:
      "Analyze resumes, tailor resumes, generate cover letters and prepare for interviews.",
    url: "https://www.offernhire.com",
    siteName: "OffernHire",
    images: [{ url: "/branding/offernhire-logo.png", alt: "OffernHire — From Resume to Offer Letter, Your Career Copilot" }],
    type: "website",
  },
};

function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          strategy="afterInteractive"
        />

        <Script
          id="offernhire-google-analytics"
          strategy="afterInteractive"
        >
          {`
            window.dataLayer = window.dataLayer || [];

            function gtag() {
              window.dataLayer.push(arguments);
            }

            window.gtag = gtag;

            gtag("js", new Date());

            gtag("config", "${GA_MEASUREMENT_ID}", {
              send_page_view: true,
              anonymize_ip: true
            });
          `}
        </Script>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLd(organizationSchema),
          }}
        />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLd(websiteSchema),
          }}
        />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLd(softwareSchema),
          }}
        />

        <Providers>{children}</Providers>
      </body>
    </html>
  );
}