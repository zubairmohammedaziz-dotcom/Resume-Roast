import BrandHeader from "@/components/BrandHeader";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Free AI Resume Checker & ATS Score",
  description:
    "Check your resume for ATS compatibility, identify missing keywords and get practical feedback to improve your resume before applying for jobs.",
  alternates: {
    canonical: "https://www.offernhire.com/ai-resume-checker",
  },
  openGraph: {
    title: "AI Resume Checker | OffernHire",
    description:
      "Understand your resume with ATS scoring, recruiter feedback and practical recommendations.",
    url: "https://www.offernhire.com/ai-resume-checker",
    siteName: "OffernHire",
    type: "website",
  },
};

const features = [
  {
    title: "ATS Resume Score",
    description:
      "Review resume structure, keyword clarity, formatting, readability and section completeness.",
  },
  {
    title: "Recruiter Score",
    description:
      "Understand how clearly your experience, achievements and professional positioning come across.",
  },
  {
    title: "Hiring Probability",
    description:
      "Get a Low, Medium or High assessment based on the information in your resume. This is an estimate, not a hiring guarantee.",
  },
  {
    title: "Resume Strengths and Weaknesses",
    description:
      "Identify areas that communicate your experience well and sections that need improvement.",
  },
  {
    title: "Keyword and Content Feedback",
    description:
      "Find opportunities to improve relevant skills, keywords, summaries and experience descriptions.",
  },
  {
    title: "Relevant Job Recommendations",
    description:
      "Explore role recommendations based on your actual experience, education and skills.",
  },
];

const steps = [
  {
    title: "Upload your resume",
    description:
      "Start with your existing resume and let OffernHire review your professional profile.",
  },
  {
    title: "Get your resume analysis",
    description:
      "Review your ATS score, recruiter score, hiring probability, strengths and areas for improvement.",
  },
  {
    title: "Understand what needs improvement",
    description:
      "Use the feedback and rewritten content previews to identify practical changes.",
  },
  {
    title: "Prepare for your next opportunity",
    description:
      "Explore relevant roles and use the resume tailoring and application preparation tools.",
  },
];

const faqs = [
  {
    question: "Is OffernHire's AI resume checker free?",
    answer:
      "Free users can complete one successful resume analysis per account. A paid Pro subscription provides unlimited resume analysis while the subscription is active. No credit card is required for the free analysis.",
  },
  {
    question: "What does an ATS resume score mean?",
    answer:
      "An ATS score is an estimate of how well your resume performs across factors such as structure, keyword clarity, formatting, readability, relevance and section completeness. It is guidance, not an actual score from an employer's applicant tracking system.",
  },
  {
    question: "What is the recruiter score?",
    answer:
      "The recruiter score evaluates factors such as clarity, credibility, professional impact, positioning and how easily a recruiter can understand your experience.",
  },
  {
    question: "Does a high ATS score guarantee an interview?",
    answer:
      "No. An ATS score cannot guarantee shortlisting or an interview. Hiring decisions depend on the employer, role requirements, competition and other factors.",
  },
  {
    question: "Can OffernHire help improve my resume?",
    answer:
      "Yes. The analysis provides feedback, strengths, weaknesses, improvement recommendations, an improved summary preview and rewritten bullet previews. You can also use the resume tailoring workspace to prepare for a target job.",
  },
  {
    question: "Can freshers use the resume checker?",
    answer:
      "Yes. Freshers, experienced professionals and career switchers can use the tool to review their resume and identify opportunities to improve it.",
  },
  {
    question: "Does OffernHire invent experience or qualifications?",
    answer:
      "OffernHire is designed to keep recommendations grounded in the information provided in your resume. It should not add qualifications, tools, experience or measurable achievements that you have not supplied. Always review suggested content before using it.",
  },
  {
    question: "Is my resume automatically sent to employers?",
    answer:
      "No. Resume analysis does not automatically submit your resume to employers. You remain responsible for reviewing your application and choosing where to apply.",
  },
];

export default function AIResumeCheckerPage() {
  return (
    <main className="offernhire-public-page min-h-screen bg-[#07070a] text-white">
      <BrandHeader />
      <section className="mx-auto max-w-6xl px-6 py-20 text-center md:py-28">
        <p className="mb-5 text-sm font-semibold uppercase tracking-[0.25em] text-purple-400">
          OffernHire Resume Analysis
        </p>

        <h1 className="mx-auto max-w-4xl text-4xl font-bold leading-tight md:text-6xl">
          AI Resume Checker for Job Seekers in India
        </h1>

        <p className="mx-auto mt-7 max-w-3xl text-lg leading-8 text-gray-300">
          Not sure whether your resume is communicating your skills and
          experience effectively? Get an ATS score, recruiter score, hiring
          probability and practical feedback to understand where your resume
          stands and what you can improve.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link
            href="/#resume-analyzer"
            className="inline-flex w-full justify-center rounded-xl bg-purple-600 px-8 py-4 text-lg font-semibold transition hover:bg-purple-500 sm:w-auto"
          >
            Check My Resume
          </Link>

          <Link
            href="/how-it-works"
            className="inline-flex w-full justify-center rounded-xl border border-white/20 px-8 py-4 text-lg font-semibold transition hover:bg-white/10 sm:w-auto"
          >
            Explore OffernHire
          </Link>
        </div>

        <p className="mt-5 text-sm text-gray-400">
          One successful free analysis per account. No credit card required.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              value: "ATS",
              title: "Resume structure and relevance",
              description:
                "Understand formatting, readability and keyword clarity.",
            },
            {
              value: "Recruiter",
              title: "Professional presentation",
              description:
                "Review the clarity, credibility and impact of your resume.",
            },
            {
              value: "Feedback",
              title: "Practical improvements",
              description:
                "Identify strengths, weaknesses and opportunities to improve.",
            },
          ].map((item) => (
            <article
              key={item.value}
              className="rounded-2xl border border-white/10 bg-white/5 p-7"
            >
              <p className="text-sm font-semibold uppercase tracking-widest text-purple-400">
                {item.value}
              </p>
              <h2 className="mt-3 text-xl font-semibold">{item.title}</h2>
              <p className="mt-3 leading-7 text-gray-400">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-bold md:text-4xl">
            What Does Our AI Resume Checker Analyse?
          </h2>
          <p className="mt-5 leading-8 text-gray-400">
            A resume is more than a list of previous jobs. Its structure,
            relevance, clarity and presentation all influence how effectively
            it communicates your professional value.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {features.map((feature) => (
            <article
              key={feature.title}
              className="rounded-2xl border border-white/10 bg-white/5 p-6"
            >
              <h3 className="text-xl font-semibold">{feature.title}</h3>
              <p className="mt-3 leading-7 text-gray-400">
                {feature.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-white/10 bg-white/[0.03] px-6 py-20">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-3xl font-bold md:text-4xl">
            What Is an ATS Resume Score?
          </h2>

          <div className="mt-7 space-y-5 leading-8 text-gray-300">
            <p>
              An Applicant Tracking System, commonly called an ATS, helps
              employers organise and review job applications. Resume
              readability, relevant skills, formatting and experience can
              influence how effectively your information is processed.
            </p>

            <p>
              An ATS resume checker reviews your document against common
              resume evaluation factors. OffernHire assesses structure,
              keyword clarity, formatting, section completeness, readability
              and relevance to provide an indicative ATS score.
            </p>

            <p>
              Remember that different employers use different recruitment
              systems and selection criteria. No third-party resume checker
              can reproduce every employer's screening process or guarantee
              that a resume will pass it.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-20">
        <h2 className="text-3xl font-bold md:text-4xl">
          How OffernHire Works
        </h2>

        <div className="mt-10 space-y-5">
          {steps.map((step, index) => (
            <article
              key={step.title}
              className="flex gap-5 rounded-2xl border border-white/10 bg-white/5 p-6"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-purple-600 font-bold">
                {index + 1}
              </span>

              <div>
                <h3 className="text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 leading-7 text-gray-400">
                  {step.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-white/10 bg-white/[0.03] px-6 py-20">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-3xl font-bold md:text-4xl">
            More Than an Online Resume Checker
          </h2>

          <p className="mt-6 leading-8 text-gray-300">
            Improving your resume is one step in your job search. OffernHire
            brings together tools that help you prepare for the next steps
            too. Explore relevant job recommendations, tailor your resume
            for a target opportunity, prepare a cover letter and practise
            role-specific interview questions.
          </p>

          <p className="mt-5 leading-8 text-gray-300">
            The goal is to help you move through your job search with more
            clarity, better preparation and a stronger understanding of
            your application.
          </p>

          <Link
            href="/how-it-works"
            className="mt-8 inline-flex rounded-xl border border-purple-400 px-7 py-3 font-semibold text-purple-300 transition hover:bg-purple-500/10"
          >
            Explore Career Tools
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-20">
        <h2 className="text-3xl font-bold md:text-4xl">
          Frequently Asked Questions
        </h2>

        <div className="mt-9 space-y-5">
          {faqs.map((faq) => (
            <article
              key={faq.question}
              className="rounded-2xl border border-white/10 bg-white/5 p-6"
            >
              <h3 className="text-lg font-semibold">{faq.question}</h3>
              <p className="mt-3 leading-7 text-gray-400">{faq.answer}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="px-6 py-24 text-center">
        <div className="mx-auto max-w-4xl rounded-3xl border border-purple-500/30 bg-purple-500/10 px-6 py-14">
          <h2 className="text-3xl font-bold md:text-4xl">
            Understand Your Resume Before Your Next Application
          </h2>

          <p className="mx-auto mt-5 max-w-2xl leading-8 text-gray-300">
            Discover what is working, identify what needs improvement and
            take a more informed approach to your next job application.
          </p>

          <Link
            href="/#resume-analyzer"
            className="mt-9 inline-flex rounded-xl bg-purple-600 px-8 py-4 text-lg font-semibold transition hover:bg-purple-500"
          >
            Analyse My Resume
          </Link>

          <p className="mt-4 text-sm text-gray-400">
            One successful free analysis per account.
          </p>
        </div>
      </section>
    </main>
  );
}
