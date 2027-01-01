import BrandHeader from "@/components/BrandHeader";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { seoPages } from "@/lib/seoPages";

const BASE_URL = "https://www.offernhire.com";

export function generateStaticParams() {
  return Object.keys(seoPages).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = seoPages[slug];

  if (!page) return {};

  return {
    title: page.title,
    description: page.description,
    alternates: {
      canonical: `${BASE_URL}/${slug}`,
    },
    openGraph: {
      title: page.title,
      description: page.description,
      url: `${BASE_URL}/${slug}`,
      siteName: "OffernHire",
      type: "website",
    },
  };
}

export default async function SEOPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = seoPages[slug];

  if (!page) notFound();

  const relatedPages = page.related
    .filter((relatedSlug) => relatedSlug !== slug && seoPages[relatedSlug])
    .map((relatedSlug) => ({
      slug: relatedSlug,
      ...seoPages[relatedSlug],
    }));

  return (
    <main className="offernhire-public-page min-h-screen bg-[#07070a] text-white">
      <BrandHeader />
      <section className="mx-auto max-w-5xl px-6 py-20 text-center md:py-24">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-purple-400">
          OffernHire Career Copilot
        </p>

        <h1 className="mx-auto mt-5 max-w-4xl text-4xl font-bold leading-tight md:text-6xl">
          {page.heading}
        </h1>

        <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-gray-300">
          {page.intro}
        </p>

        <Link
          href={page.ctaHref}
          className="mt-9 inline-flex rounded-xl bg-purple-600 px-8 py-4 text-base font-semibold transition hover:bg-purple-500"
        >
          {page.ctaLabel}
        </Link>

        <p className="mt-4 text-sm text-gray-400">
          Review every recommendation and keep your application accurate and truthful.
        </p>
      </section>

      <div className="mx-auto max-w-5xl px-6 pb-20">
        <div className="space-y-6">
          {page.sections.map((section, index) => (
            <section
              key={`${section.heading}-${index}`}
              className="rounded-2xl border border-white/10 bg-white/[0.035] p-6 md:p-8"
            >
              <h2 className="text-2xl font-bold leading-snug md:text-3xl">
                {section.heading}
              </h2>

              {section.paragraphs.map((paragraph, paragraphIndex) => (
                <p
                  key={paragraphIndex}
                  className="mt-4 leading-8 text-gray-300"
                >
                  {paragraph}
                </p>
              ))}

              {section.bullets && section.bullets.length > 0 && (
                <ul className="mt-5 space-y-3">
                  {section.bullets.map((bullet, bulletIndex) => (
                    <li
                      key={bulletIndex}
                      className="flex gap-3 leading-7 text-gray-300"
                    >
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-purple-400" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {page.faqs.length > 0 && (
          <section className="mt-16">
            <h2 className="text-center text-3xl font-bold">
              Frequently Asked Questions
            </h2>

            <div className="mt-8 space-y-4">
              {page.faqs.map((faq, index) => (
                <article
                  key={`${faq.question}-${index}`}
                  className="rounded-xl border border-white/10 bg-white/[0.035] p-6"
                >
                  <h3 className="text-lg font-semibold">{faq.question}</h3>
                  <p className="mt-3 leading-7 text-gray-300">{faq.answer}</p>
                </article>
              ))}
            </div>
          </section>
        )}

        {relatedPages.length > 0 && (
          <section className="mt-16">
            <h2 className="text-2xl font-bold">Related Career Guides and Tools</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              {relatedPages.map((related) => (
                <Link
                  key={related.slug}
                  href={`/${related.slug}`}
                  className="rounded-xl border border-white/10 p-5 transition hover:border-purple-500/50 hover:bg-white/[0.04]"
                >
                  <span className="font-semibold">{related.heading}</span>
                  <span className="mt-2 block text-sm leading-6 text-gray-400">
                    {related.description}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="mt-16 rounded-2xl border border-purple-500/20 bg-purple-500/[0.06] px-6 py-10 text-center">
          <h2 className="text-2xl font-bold">Take the next step in your job search</h2>
          <p className="mx-auto mt-3 max-w-2xl leading-7 text-gray-300">
            Turn practical career insights into a stronger, more relevant application.
          </p>
          <Link
            href={page.ctaHref}
            className="mt-6 inline-flex rounded-xl bg-purple-600 px-7 py-3 font-semibold transition hover:bg-purple-500"
          >
            {page.ctaLabel}
          </Link>
        </section>
      </div>
    </main>
  );
}
