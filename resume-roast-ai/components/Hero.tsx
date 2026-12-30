export default function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden rounded-[2rem] border border-[#D7E3F0] bg-white px-4 py-12 shadow-[0_20px_60px_rgba(38,54,75,0.08)] sm:px-8 sm:py-16 md:px-12 md:py-24 lg:px-16"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute left-1/2 top-[-220px] h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-[#477DB8]/[0.13] blur-[140px]" />

        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#477DB8]/50 to-transparent" />

        <div className="absolute inset-0 bg-[linear-gradient(rgba(71,125,184,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(71,125,184,0.035)_1px,transparent_1px)] bg-[size:42px_42px] [mask-image:linear-gradient(to_bottom,black,transparent_72%)]" />
      </div>

      <div className="relative mx-auto max-w-7xl">
        <div className="mx-auto max-w-5xl text-center">
          <div className="inline-flex max-w-full items-center gap-2.5 rounded-full border border-[#477DB8]/20 bg-[#477DB8]/[0.07] px-4 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#35699F] opacity-50 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#35699F]" />
            </span>

            <span className="text-center text-[10px] font-semibold uppercase tracking-[0.16em] text-[#35699F] sm:text-[11px] sm:tracking-[0.2em]">
              Know Which Jobs Are Worth Applying For
            </span>
          </div>

          <h1
            id="hero-title"
            className="mx-auto mt-6 max-w-6xl text-balance text-[clamp(2.1rem,8vw,2.65rem)] font-semibold leading-[1.04] sm:mt-8 sm:leading-[0.98] tracking-[-0.055em] text-[#26364B] sm:text-6xl md:text-7xl lg:text-[5.1rem]"
          >
            Stop applying to hundreds of jobs.
            <span className="mt-2 block bg-gradient-to-r from-[#35699F] via-[#477DB8] to-[#477DB8] bg-clip-text text-transparent">
              Apply where you&apos;re most likely to get hired.
            </span>
          </h1>

          <p className="mt-5 text-center text-2xl font-extrabold tracking-tight text-[#35699F] sm:text-3xl md:text-4xl">
            Get Hired Faster.
          </p>

          <p className="mx-auto mt-5 max-w-4xl text-pretty text-base leading-8 text-[#617187] md:text-lg">
            Upload your resume and OffernHire instantly tells you which jobs
            match your profile, why recruiters are likely to shortlist or
            reject you, what to improve before applying, and prepares your
            complete application in one AI-powered career workspace.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href="#resume-analyzer"
              className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#477DB8] px-7 py-3.5 text-sm font-bold text-white shadow-[0_8px_24px_rgba(71,125,184,0.18)] transition duration-200 hover:bg-[#35699F] hover:shadow-[0_10px_28px_rgba(71,125,184,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#477DB8] focus-visible:ring-offset-2 focus-visible:ring-offset-white sm:w-auto sm:min-w-[220px]"
            >
              Analyze my resume free
              <ArrowRightIcon />
            </a>

            <a
              href="#features"
              className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#D7E3F0] bg-[#F5F8FC] px-7 py-3.5 text-sm font-semibold text-[#617187] transition duration-200 hover:border-[#477DB8] hover:bg-white/[0.065] hover:text-[#26364B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#477DB8]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white sm:w-auto sm:min-w-[190px]"
            >
              See how it works
            </a>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#617187]">
            <InlineTrustItem label="ATS and recruiter analysis" />
            <InlineTrustItem label="No credit card required" />
            <InlineTrustItem label="Private and secure" />
          </div>
        </div>

        <div className="mx-auto mt-14 grid max-w-5xl gap-3 sm:grid-cols-3">
          <OutcomeCard
            number="01"
            title="Know your chances"
            description="Understand why recruiters may shortlist or reject your resume before you spend time applying."
          />

          <OutcomeCard
            number="02"
            title="Choose smarter opportunities"
            description="Compare jobs against your skills, experience and seniority so you focus where you are most competitive."
          />

          <OutcomeCard
            number="03"
            title="Win more interviews"
            description="Tailor your resume, generate a role-specific cover letter and prepare with AI interview coaching."
          />
        </div>

        <div className="mx-auto mt-6 max-w-6xl overflow-hidden rounded-[1.75rem] border border-[#D7E3F0] bg-[#F5F8FC] p-3 shadow-[0_20px_60px_rgba(38,54,75,0.08)] sm:p-4 md:p-5">
          <div className="overflow-hidden rounded-[1.4rem] border border-[#D7E3F0] bg-white/35">
            <div className="flex flex-col gap-5 border-b border-[#D7E3F0] px-5 py-5 sm:px-6 md:flex-row md:items-center md:justify-between">
              <div className="text-left">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#477DB8]/20 bg-[#477DB8]/[0.08] text-[#477DB8]">
                    <CopilotIcon />
                  </span>

                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#35699F]">
                    OffernHire Opportunity Intelligence
                  </p>
                </div>

                <h2 className="mt-4 text-2xl font-semibold tracking-[-0.025em] text-[#26364B] md:text-3xl">
                  Your AI career decision dashboard
                </h2>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#617187]">
                  Don&apos;t waste time applying to every opening. OffernHire
                  identifies your strongest opportunities, explains why they fit
                  your profile, highlights rejection risks and prepares each
                  application before you apply.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <MetricPill label="Best match" value="89" suffix="%" />
                <MetricPill
                  label="Interview ready"
                  value="92"
                  suffix="%"
                />
                <MetricPill label="Rejection risks" value="3" />
              </div>
            </div>

            <div className="grid gap-px bg-[#D7E3F0] md:grid-cols-3">
              <PreviewCard
                eyebrow="Recruiter intelligence"
                title="See what recruiters see"
                description="Understand your ATS readiness, recruiter appeal, missing keywords and the issues weakening your profile."
                icon={<AnalysisIcon />}
              />

              <PreviewCard
                eyebrow="Opportunity intelligence"
                title="Know where you can compete"
                description="Compare your best, safest and stretch opportunities and understand why each job deserves your attention."
                icon={<BriefcaseIcon />}
              />

              <PreviewCard
                eyebrow="Application intelligence"
                title="Prepare before you apply"
                description="Create a targeted resume, role-specific cover letter and interview strategy for every important opportunity."
                icon={<DocumentIcon />}
              />
            </div>
          </div>
        </div>

        <div className="mx-auto mt-5 flex max-w-5xl flex-col items-center justify-between gap-4 rounded-2xl border border-[#D7E3F0] bg-[#F5F8FC] px-5 py-4 text-center sm:flex-row sm:text-left">
          <div>
            <p className="text-sm font-semibold text-[#26364B]">
              Every application should have a reason. Every interview should
              have a strategy.
            </p>

            <p className="mt-1 text-xs leading-5 text-[#617187]">
              Upload your resume and get a clear, personalized action plan in
              minutes.
            </p>
          </div>

          <a
            href="#resume-analyzer"
            className="group inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-[#477DB8] transition hover:text-[#35699F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#477DB8] focus-visible:ring-offset-4 focus-visible:ring-offset-white"
          >
            Start with a free analysis
            <ArrowRightIcon />
          </a>
        </div>
      </div>
    </section>
  );
}

function InlineTrustItem({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <CheckIcon />
      {label}
    </span>
  );
}

function OutcomeCard({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <article className="group rounded-2xl border border-[#D7E3F0] bg-[#F5F8FC] p-5 text-left transition duration-200 hover:border-[#477DB8]/20 hover:bg-[#477DB8]/[0.035]">
      <div className="flex items-center justify-between">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#477DB8]/20 bg-[#477DB8]/[0.07] text-[10px] font-bold text-[#35699F]">
          {number}
        </span>

        <span className="h-px w-10 bg-gradient-to-r from-orange-500/40 to-transparent" />
      </div>

      <h2 className="mt-5 text-base font-semibold text-[#26364B]">{title}</h2>

      <p className="mt-2 text-sm leading-6 text-[#617187]">{description}</p>
    </article>
  );
}

function MetricPill({
  label,
  value,
  suffix,
}: {
  label: string;
  value: string;
  suffix?: string;
}) {
  return (
    <div className="min-w-[82px] rounded-xl border border-[#D7E3F0] bg-[#F5F8FC] px-3 py-3 text-left">
      <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-[#8492A5]">
        {label}
      </p>

      <p className="mt-1.5 text-sm font-semibold text-[#26364B]">
        {value}
        {suffix && (
          <span className="ml-0.5 text-[10px] font-medium text-[#617187]">
            {suffix}
          </span>
        )}
      </p>
    </div>
  );
}

function PreviewCard({
  eyebrow,
  title,
  description,
  icon,
}: {
  eyebrow: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}) {
  return (
    <article className="bg-white p-5 text-left sm:p-6">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D7E3F0] bg-[#F5F8FC] text-[#477DB8]">
        {icon}
      </div>

      <p className="mt-5 text-[10px] font-semibold uppercase tracking-[0.17em] text-[#8492A5]">
        {eyebrow}
      </p>

      <h3 className="mt-2 text-base font-semibold text-[#26364B]">{title}</h3>

      <p className="mt-2 text-sm leading-6 text-[#617187]">{description}</p>
    </article>
  );
}

function ArrowRightIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
      aria-hidden="true"
    >
      <path
        d="M5 12h14m-5-5 5 5-5 5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-3.5 w-3.5 text-emerald-400"
      aria-hidden="true"
    >
      <path
        d="m5 12 4 4L19 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CopilotIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path
        d="M12 3 4.8 7v5c0 4.6 2.8 7.6 7.2 9 4.4-1.4 7.2-4.4 7.2-9V7L12 3Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M9 12.5 11 14.5 15.5 10"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AnalysisIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path
        d="M5 18V9m5 9V5m5 13v-6m4 6V3"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BriefcaseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path
        d="M9 6V4h6v2M4 8h16v11H4V8Zm0 4c5 2 11 2 16 0"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DocumentIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path
        d="M7 3h7l4 4v14H7V3Zm7 0v5h5M10 13h5M10 17h5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}