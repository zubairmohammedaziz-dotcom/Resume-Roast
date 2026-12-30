"use client";

import { useEffect, useMemo, useState } from "react";
import type { Report } from "../types/report";
import { downloadResumePdf } from "../lib/pdfResume";
import { downloadResumeDocx } from "../lib/docxResume";
import { recommendResumeTemplate, type ResumeTemplateId } from "../lib/resumeTemplates";
import { jsPDF } from "jspdf";
import InterviewPrep from "./InterviewPrep";
import ResumePreview from "./ResumePreview";

type Props = {
  report: Report;
  job: {
    company: string;
    role: string;
    url?: string;
    tailoringBrief: string;
  } | null;
  onApply: () => void;
};

type WorkspacePanel = "resume" | "cover-letter" | "interview";

type TailoredResult = {
  candidateName?: string;
  headline?: string;

  contact?: {
    email?: string;
    phone?: string;
    location?: string;
    linkedin?: string;
  };

  tailoredSummary: string;
  tailoredBullets: string[];
  tailoredSkills: string[];

  experience?: {
    jobTitle?: string;
    company?: string;
    duration?: string;
    bullets?: string[];
  }[];

  education?: {
    degree?: string;
    college?: string;
    year?: string;
  }[];

  certifications?: string[];

  projects?: {
    title?: string;
    description?: string;
  }[];

  coverLetter: string;
  tailoredScore?: number;
};

type CoverLetterTone =
  | "professional"
  | "confident"
  | "executive"
  | "warm";

type PremiumCoverLetterResult = {
  coverLetter: string;
  subjectLine?: string;
  openingHook?: string;
  keyStrengths?: string[];
  qualityScore?: number;
};

export default function TailorResume({ report, job, onApply }: Props) {
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState<TailoredResult | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<ResumeTemplateId>(() => recommendResumeTemplate(report.experience?.length || 0, report.education?.length || 0, report.projects?.length || 0));
  const [loading, setLoading] = useState(false);
  const [activePanel, setActivePanel] =
    useState<WorkspacePanel>("resume");
  const [message, setMessage] = useState("");
  const [coverLetterResult, setCoverLetterResult] =
    useState<PremiumCoverLetterResult | null>(null);
  const [coverLetterDraft, setCoverLetterDraft] = useState("");
  const [coverLetterTone, setCoverLetterTone] =
    useState<CoverLetterTone>("professional");
  const [coverLetterLoading, setCoverLetterLoading] = useState(false);

  const candidateName =
    report.candidateName?.trim() || "Candidate Name";

  const headline =
    report.headline?.trim() || "Professional Candidate";

  const tailoredScore = useMemo(() => {
    if (typeof result?.tailoredScore === "number") {
      return Math.min(
        98,
        Math.max(0, Math.round(result.tailoredScore))
      );
    }

    if (result) {
      return Math.min(
        98,
        Math.max(70, Math.round(report.atsScore + 12))
      );
    }

    return report.atsScore;
  }, [report.atsScore, result]);

  const previewSummary =
    result?.tailoredSummary || report.improvedSummary;

  const previewBullets =
    result?.tailoredBullets?.length
      ? result.tailoredBullets
      : report.rewrittenBullets;

  const previewSkills =
    result?.tailoredSkills?.length
      ? result.tailoredSkills
      : report.optimizedSkills;

  const previewExperience =
    result?.experience?.length
      ? result.experience
      : report.experience || [];

  const previewEducation =
    result?.education?.length
      ? result.education
      : report.education || [];

  const previewCertifications =
    result?.certifications?.length
      ? result.certifications
      : report.certifications || [];

  const previewProjects =
    result?.projects?.length
      ? result.projects
      : report.projects || [];

  useEffect(() => {
    if (!job) return;

    setJobDescription(job.tailoringBrief);
    setActivePanel("resume");
    setMessage("Job details added. Review and tailor your resume.");
  }, [job]);

  async function handleTailor() {
    if (jobDescription.trim().length < 20) {
      setMessage(
        "Add a complete job description before tailoring."
      );
      return;
    }

    setLoading(true);
    setMessage("Building your targeted resume...");
    setActivePanel("resume");

    try {
      const response = await fetch("/api/tailor", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          report,
          jobDescription,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        setMessage(
          data.message ||
            "The tailored resume could not be generated."
        );
        return;
      }

      setResult(data);

      if (typeof data.coverLetter === "string" && data.coverLetter.trim()) {
        setCoverLetterResult({
          coverLetter: data.coverLetter.trim(),
          qualityScore:
            typeof data.tailoredScore === "number"
              ? Math.min(96, Math.max(70, Math.round(data.tailoredScore)))
              : undefined,
        });
        setCoverLetterDraft(data.coverLetter.trim());
      }

      setMessage("Your targeted resume is ready.");
    } catch (error) {
      console.error("Tailor resume error:", error);
      setMessage(
        "Something went wrong while tailoring the resume."
      );
    } finally {
      setLoading(false);
    }
  }

  function downloadTailoredResume() {
    if (!result) {
      setMessage(
        "Generate the tailored resume before downloading."
      );
      return;
    }

    downloadResumePdf({
      candidateName:
        result.candidateName || candidateName,
      headline: result.headline || headline,
      contact: result.contact || report.contact,

      tailoredSummary: result.tailoredSummary,
      tailoredBullets: result.tailoredBullets,
      tailoredSkills: result.tailoredSkills,

      experience: result.experience || [],
      education: result.education || [],
      certifications: result.certifications || [],
      projects: result.projects || [],
      templateId: selectedTemplate,
    });
  }

  async function downloadEditableResume() {
    await downloadResumeDocx({
      candidateName: result?.candidateName || candidateName,
      headline: result?.headline || headline,
      contact: result?.contact || report.contact,
      tailoredSummary: previewSummary,
      tailoredBullets: previewBullets,
      tailoredSkills: previewSkills,
      experience: previewExperience,
      education: previewEducation,
      certifications: previewCertifications,
      projects: previewProjects,
      templateId: selectedTemplate,
    });
  }

  function downloadCoverLetter() {
    const letter = coverLetterDraft.trim();

    if (!letter) {
      setMessage("Generate your premium cover letter before downloading.");
      return;
    }

    const pdf = new jsPDF({ unit: "mm", format: "a4" });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 22;
    const contentWidth = pageWidth - margin * 2;
    let y = 25;

    const addPageIfNeeded = (height: number) => {
      if (y + height > pageHeight - 22) {
        pdf.addPage();
        y = 24;
      }
    };

    // Premium document header
    pdf.setFillColor(245, 125, 40);
    pdf.rect(margin, y, 12, 2, "F");
    y += 12;

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(19);
    pdf.setTextColor(25, 25, 25);
    pdf.text(candidateName, margin, y);
    y += 8;

    const contact = report.contact || {};
    const contactLine = [
      contact.email,
      contact.phone,
      contact.location,
      contact.linkedin,
    ].filter(Boolean).join("  |  ");

    if (contactLine) {
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8.5);
      pdf.setTextColor(95, 95, 95);
      const contactLines = pdf.splitTextToSize(contactLine, contentWidth);
      pdf.text(contactLines, margin, y);
      y += contactLines.length * 4 + 5;
    } else {
      y += 3;
    }

    pdf.setDrawColor(225, 225, 225);
    pdf.line(margin, y, pageWidth - margin, y);
    y += 12;

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(10);
    pdf.setTextColor(225, 105, 25);
    pdf.text("COVER LETTER", margin, y);
    y += 9;

    if (coverLetterResult?.subjectLine) {
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11);
      pdf.setTextColor(35, 35, 35);
      const subjectLines = pdf.splitTextToSize(
        coverLetterResult.subjectLine,
        contentWidth
      );
      pdf.text(subjectLines, margin, y);
      y += subjectLines.length * 5 + 7;
    }

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(10.5);
    pdf.setTextColor(45, 45, 45);

    const paragraphs = letter
      .replace(/\r\n/g, "\n")
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);

    for (const paragraph of paragraphs) {
      const lines = pdf.splitTextToSize(paragraph, contentWidth);
      const paragraphHeight = lines.length * 5.8 + 5;
      addPageIfNeeded(paragraphHeight);
      pdf.text(lines, margin, y, { lineHeightFactor: 1.45 });
      y += paragraphHeight;
    }

    // Consistent footer and page numbering
    const pageCount = pdf.getNumberOfPages();
    for (let page = 1; page <= pageCount; page++) {
      pdf.setPage(page);
      pdf.setDrawColor(230, 230, 230);
      pdf.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(130, 130, 130);
      pdf.text("Prepared with OffernHire", margin, pageHeight - 10);
      pdf.text(`${page} / ${pageCount}`, pageWidth - margin, pageHeight - 10, {
        align: "right",
      });
    }

    const filename = `${candidateName
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .replace(/_+/g, "_")}_Cover_Letter.pdf`;

    pdf.save(filename);
    setMessage("Professionally formatted cover letter PDF downloaded.");
  }

  async function generatePremiumCoverLetter() {
    if (jobDescription.trim().length < 100) {
      setMessage(
        "Paste a complete job description of at least 100 characters."
      );
      return;
    }

    setCoverLetterLoading(true);
    setMessage("Writing your premium cover letter...");
    setActivePanel("cover-letter");

    try {
      const response = await fetch("/api/cover-letter", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          report,
          jobDescription,
          tone: coverLetterTone,
          tailoredResume: result
            ? {
                candidateName:
                  result.candidateName || candidateName,
                headline: result.headline || headline,
                tailoredSummary: result.tailoredSummary,
                tailoredBullets: result.tailoredBullets,
                tailoredSkills: result.tailoredSkills,
                experience: result.experience || [],
              }
            : undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        setMessage(
          data.message || "The premium cover letter could not be generated."
        );
        return;
      }

      const nextResult: PremiumCoverLetterResult = {
        coverLetter:
          typeof data.coverLetter === "string"
            ? data.coverLetter.trim()
            : "",
        subjectLine:
          typeof data.subjectLine === "string"
            ? data.subjectLine.trim()
            : "",
        openingHook:
          typeof data.openingHook === "string"
            ? data.openingHook.trim()
            : "",
        keyStrengths: Array.isArray(data.keyStrengths)
          ? data.keyStrengths.filter(
              (value: unknown): value is string =>
                typeof value === "string" && Boolean(value.trim())
            )
          : [],
        qualityScore:
          typeof data.qualityScore === "number"
            ? Math.min(98, Math.max(0, Math.round(data.qualityScore)))
            : undefined,
      };

      if (!nextResult.coverLetter) {
        setMessage("The AI returned an empty cover letter. Please retry.");
        return;
      }

      setCoverLetterResult(nextResult);
      setCoverLetterDraft(nextResult.coverLetter);
      setMessage("Your premium cover letter is ready.");
    } catch (error) {
      console.error("Premium cover letter error:", error);
      setMessage(
        "Something went wrong while generating the cover letter."
      );
    } finally {
      setCoverLetterLoading(false);
    }
  }

  async function copyText(
    text: string,
    successMessage: string
  ) {
    try {
      await navigator.clipboard.writeText(text);
      setMessage(successMessage);
    } catch {
      setMessage("Unable to copy. Please try again.");
    }
  }

  function printResume() {
    window.print();
  }

  return (
    <section
      id="tailor-resume-section"
      className="overflow-hidden rounded-[2rem] border border-[#D7E3F0] bg-white shadow-2xl"
    >
      <WorkspaceTopbar
        tailoredScore={tailoredScore}
        resultReady={Boolean(result)}
      />

      <div className="grid min-h-[760px] xl:grid-cols-[430px_minmax(0,1fr)]">
        <aside className="border-b border-[#D7E3F0] bg-white xl:border-b-0 xl:border-r">
          <div className="p-5 md:p-7">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#477DB8]">
              Target role
            </p>

            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-[#26364B]">
              Tailor your application
            </h2>

            <p className="mt-3 text-sm leading-6 text-[#617187]">
              Paste the target job description or select a
              recommended role. The preview updates after
              tailoring.
            </p>

            <label
              htmlFor="job-description"
              className="mt-7 block text-sm font-medium text-[#26364B]"
            >
              Job description
            </label>

            <div className="relative mt-3">
              <textarea
                id="job-description"
                value={jobDescription}
                onChange={(event) => {
                  setJobDescription(event.target.value);
                  setMessage("");
                }}
                placeholder="Paste the complete job description here..."
                className="min-h-[250px] w-full resize-none rounded-2xl border border-[#D7E3F0] bg-[#F5F8FC] p-4 text-sm leading-6 text-[#26364B] outline-none transition placeholder:text-[#617187] focus:border-[#477DB8]/70 focus:ring-4 focus:ring-[#477DB8]/20"
              />

              <span className="absolute bottom-3 right-3 text-xs text-[#617187]">
                {jobDescription.trim().length} characters
              </span>
            </div>

            <button
              onClick={handleTailor}
              disabled={loading}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#477DB8] px-5 py-3.5 font-semibold text-white transition hover:bg-[#35699F] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <SpinnerIcon />
                  Tailoring resume
                </>
              ) : (
                <>
                  <SparkIcon />
                  Generate targeted resume
                </>
              )}
            </button>

            {message && (
              <div
                className={`mt-4 rounded-xl border px-4 py-3 text-sm leading-6 ${
                  result
                    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                    : "border-[#D7E3F0] bg-[#F5F8FC] text-[#617187]"
                }`}
              >
                {message}
              </div>
            )}

            {loading && (
              <ProcessingCard />
            )}
          </div>

          <div className="border-t border-[#D7E3F0] p-5 md:p-7">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#617187]">
              Application tools
            </p>

            <nav className="mt-4 space-y-2">
              <PanelButton
                active={activePanel === "resume"}
                label="Resume"
                description="Preview and export"
                icon={<DocumentIcon />}
                onClick={() => setActivePanel("resume")}
              />

              <PanelButton
                active={activePanel === "cover-letter"}
                label="Cover letter"
                description={
                  coverLetterDraft
                    ? "Premium letter ready"
                    : "Generate for the target role"
                }
                icon={<LetterIcon />}
                onClick={() =>
                  setActivePanel("cover-letter")
                }
              />

              <PanelButton
                active={activePanel === "interview"}
                label="Interview preparation"
                description="Questions for the target role"
                icon={<InterviewIcon />}
                onClick={() =>
                  setActivePanel("interview")
                }
              />
            </nav>

            {job && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={onApply}
                  disabled={!job.url}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#477DB8] px-5 py-3.5 font-semibold text-white transition hover:bg-[#35699F] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Apply to {job.company}
                  <span aria-hidden="true">↗</span>
                </button>
                {!job.url && (
                  <p className="mt-2 text-xs leading-5 text-amber-400">
                    The employer has not provided a direct application link for this opportunity.
                  </p>
                )}
              </div>
            )}
          </div>
        </aside>

        <main className="min-w-0 bg-[#080808]">
          {activePanel === "resume" && (
            <ResumeWorkspace
              report={report}
              result={result}
              candidateName={candidateName}
              headline={headline}
              tailoredScore={tailoredScore}
              summary={previewSummary}
              bullets={previewBullets}
              skills={previewSkills}
              experience={previewExperience}
              education={previewEducation}
              certifications={previewCertifications}
              projects={previewProjects}
              templateId={selectedTemplate}
              onTemplateChange={setSelectedTemplate}
              onDownload={downloadTailoredResume}
              onDownloadDocx={downloadEditableResume}
              onCopy={() =>
                copyText(
                  previewSummary,
                  "Professional summary copied."
                )
              }
              onPrint={printResume}
            />
          )}

          {activePanel === "cover-letter" && (
            <CoverLetterWorkspace
              coverLetter={coverLetterDraft}
              result={coverLetterResult}
              tone={coverLetterTone}
              loading={coverLetterLoading}
              canGenerate={jobDescription.trim().length >= 100}
              onToneChange={setCoverLetterTone}
              onGenerate={generatePremiumCoverLetter}
              onChange={setCoverLetterDraft}
              onCopy={() =>
                copyText(
                  coverLetterDraft,
                  "Cover letter copied."
                )
              }
              onDownload={downloadCoverLetter}
            />
          )}

          {activePanel === "interview" && (
            <InterviewWorkspace
              jobDescription={jobDescription}
              summary={previewSummary}
              bullets={previewBullets}
              skills={previewSkills}
            />
          )}
        </main>
      </div>
    </section>
  );
}

function WorkspaceTopbar({
  tailoredScore,
  resultReady,
}: {
  tailoredScore: number;
  resultReady: boolean;
}) {
  return (
    <header className="flex flex-col justify-between gap-5 border-b border-[#D7E3F0] bg-white px-5 py-5 md:flex-row md:items-center md:px-7">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#617187]">
          Application studio
        </p>

        <h1 className="mt-2 text-xl font-semibold text-[#26364B]">
          Resume tailoring workspace
        </h1>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <StatusMetric
          label="ATS match"
          value={`${tailoredScore}%`}
          tone="orange"
        />

        <StatusMetric
          label="Resume status"
          value={resultReady ? "Ready" : "Draft"}
          tone={resultReady ? "green" : "neutral"}
        />
      </div>
    </header>
  );
}

function ResumeWorkspace({
  report,
  result,
  candidateName,
  headline,
  tailoredScore,
  summary,
  bullets,
  skills,
  experience,
  education,
  certifications,
  projects,
  templateId,
  onTemplateChange,
  onDownload,
  onDownloadDocx,
  onCopy,
  onPrint,
}: {
  report: Report;
  result: TailoredResult | null;
  candidateName: string;
  headline: string;
  tailoredScore: number;
  summary: string;
  bullets: string[];
  skills: string[];
  experience: NonNullable<TailoredResult["experience"]>;
  education: NonNullable<TailoredResult["education"]>;
  certifications: string[];
  projects: NonNullable<TailoredResult["projects"]>;
  templateId: ResumeTemplateId;
  onTemplateChange: (id: ResumeTemplateId) => void;
  onDownload: () => void;
  onDownloadDocx: () => void;
  onCopy: () => void;
  onPrint: () => void;
}) {
  return (
    <div className="p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#D7E3F0] bg-white p-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#617187]">
            Live preview
          </p>

          <p className="mt-1 text-sm text-[#617187]">
            {result
              ? "Your targeted resume is ready for review."
              : "This preview uses your analyzed resume until you generate a targeted version."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <ActionButton
            label="Copy summary"
            icon={<CopyIcon />}
            onClick={onCopy}
            variant="secondary"
          />

          <ActionButton
            label="Print"
            icon={<PrintIcon />}
            onClick={onPrint}
            variant="secondary"
          />

          <ActionButton
            label="Download Word"
            icon={<DownloadIcon />}
            onClick={onDownloadDocx}
            variant="secondary"
          />

          <ActionButton
            label="Download PDF"
            icon={<DownloadIcon />}
            onClick={onDownload}
            variant="primary"
          />
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <MetricCard
          label="ATS match"
          value={`${tailoredScore}%`}
          description="Target role alignment"
        />

        <MetricCard
          label="Keywords"
          value={`${skills.length}`}
          description="Relevant skills included"
        />

        <MetricCard
          label="Status"
          value={result ? "Ready" : "Preview"}
          description={
            result
              ? "Available to download"
              : "Generate to finalize"
          }
        />
      </div>

      <div className="mt-5 xl:sticky xl:top-5">
        <ResumePreview
          name={result?.candidateName || candidateName}
          headline={result?.headline || headline}
          contact={result?.contact || report.contact}
          summary={summary}
          bullets={bullets}
          skills={skills}
          experience={experience}
          education={education}
          certifications={certifications}
          projects={projects}
          templateId={templateId}
          onTemplateChange={onTemplateChange}
        />
      </div>
    </div>
  );
}

function CoverLetterWorkspace({
  coverLetter,
  result,
  tone,
  loading,
  canGenerate,
  onToneChange,
  onGenerate,
  onChange,
  onCopy,
  onDownload,
}: {
  coverLetter: string;
  result: PremiumCoverLetterResult | null;
  tone: CoverLetterTone;
  loading: boolean;
  canGenerate: boolean;
  onToneChange: (tone: CoverLetterTone) => void;
  onGenerate: () => void;
  onChange: (value: string) => void;
  onCopy: () => void;
  onDownload: () => void;
}) {
  const wordCount = coverLetter.trim()
    ? coverLetter.trim().split(/\s+/).length
    : 0;

  return (
    <div className="p-5 md:p-8">
      <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#477DB8]">
            Premium cover letter
          </p>

          <h2 className="mt-2 text-2xl font-semibold text-[#26364B]">
            A role-specific letter that sounds human
          </h2>

          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#617187]">
            Generate a truthful, recruiter-ready letter from your resume and
            the target job description. You can edit every sentence before
            copying or downloading it.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <label className="block">
            <span className="mb-2 block text-xs font-medium text-[#617187]">
              Writing tone
            </span>

            <select
              value={tone}
              onChange={(event) =>
                onToneChange(event.target.value as CoverLetterTone)
              }
              disabled={loading}
              className="h-[42px] rounded-xl border border-[#D7E3F0] bg-[#F5F8FC] px-3 text-sm text-[#26364B] outline-none transition focus:border-[#477DB8]/60 disabled:opacity-50"
            >
              <option value="professional">Professional</option>
              <option value="confident">Confident</option>
              <option value="executive">Executive</option>
              <option value="warm">Warm and human</option>
            </select>
          </label>

          <button
            onClick={onGenerate}
            disabled={loading || !canGenerate}
            className="inline-flex h-[42px] items-center justify-center gap-2 rounded-xl bg-[#477DB8] px-4 text-sm font-semibold text-white transition hover:bg-[#35699F] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <SpinnerIcon />
                Writing letter
              </>
            ) : (
              <>
                <SparkIcon />
                {coverLetter ? "Regenerate" : "Generate premium letter"}
              </>
            )}
          </button>
        </div>
      </div>

      {!canGenerate && (
        <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/[0.07] px-4 py-3 text-sm leading-6 text-amber-200">
          Paste a complete job description in the left panel before generating
          the premium cover letter.
        </div>
      )}

      {loading && (
        <div className="mt-6">
          <ProcessingCard />
        </div>
      )}

      {coverLetter && !loading ? (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <MetricCard
              label="Quality score"
              value={
                typeof result?.qualityScore === "number"
                  ? `${result.qualityScore}%`
                  : "Ready"
              }
              description="Recruiter and writing review"
            />

            <MetricCard
              label="Length"
              value={`${wordCount} words`}
              description="Recommended: 220–320 words"
            />

            <MetricCard
              label="Tone"
              value={
                tone === "warm"
                  ? "Warm"
                  : tone.charAt(0).toUpperCase() + tone.slice(1)
              }
              description="Adjust and regenerate anytime"
            />
          </div>

          {result?.keyStrengths?.length ? (
            <div className="mt-5 rounded-2xl border border-[#D7E3F0] bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#617187]">
                Evidence emphasized
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {result.keyStrengths.map((strength) => (
                  <span
                    key={strength}
                    className="rounded-full border border-[#477DB8]/20 bg-[#477DB8]/[0.07] px-3 py-1.5 text-xs text-[#35699F]"
                  >
                    {strength}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-[#D7E3F0] bg-white p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-medium text-[#26364B]">
                Review and personalize
              </p>
              <p className="mt-1 text-xs text-[#617187]">
                The letter is editable. Check names and application details
                before sending.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <ActionButton
                label="Copy"
                icon={<CopyIcon />}
                onClick={onCopy}
                variant="secondary"
              />

              <ActionButton
                label="Download"
                icon={<DownloadIcon />}
                onClick={onDownload}
                variant="primary"
              />
            </div>
          </div>

          <article className="mx-auto mt-5 max-w-4xl overflow-hidden rounded-2xl border border-[#D7E3F0] bg-white shadow-2xl">
            {result?.subjectLine ? (
              <div className="border-b border-slate-200 bg-slate-50 px-7 py-4 md:px-12">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
                  Suggested email subject
                </p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {result.subjectLine}
                </p>
              </div>
            ) : null}

            <div className="px-7 py-8 md:px-12 md:py-12">
              <textarea
                value={coverLetter}
                onChange={(event) => onChange(event.target.value)}
                spellCheck
                aria-label="Editable premium cover letter"
                className="min-h-[620px] w-full resize-y border-0 bg-transparent text-[15px] leading-8 text-slate-900 outline-none"
              />
            </div>
          </article>
        </>
      ) : !loading ? (
        <EmptyState
          icon={<LetterIcon />}
          title="Create your premium cover letter"
          description="Choose a tone and generate a role-specific letter using your verified resume evidence and the target job description."
        />
      ) : null}
    </div>
  );
}


function InterviewWorkspace({
  jobDescription,
  summary,
  bullets,
  skills,
}: {
  jobDescription: string;
  summary: string;
  bullets: string[];
  skills: string[];
}) {
  if (!jobDescription.trim()) {
    return (
      <div className="p-5 md:p-8">
        <EmptyState
          icon={<InterviewIcon />}
          title="Add a job description"
          description="Interview preparation is generated for the specific role you are targeting."
        />
      </div>
    );
  }

  return (
    <div className="p-5 md:p-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#477DB8]">
          Interview preparation
        </p>

        <h2 className="mt-2 text-2xl font-semibold text-[#26364B]">
          Practice for the target role
        </h2>

        <p className="mt-3 max-w-2xl text-sm leading-6 text-[#617187]">
          Generate questions based on the role, your resume
          and the experience highlighted in your application.
        </p>
      </div>

      <div className="mt-7">
        <InterviewPrep
          jobDescription={jobDescription}
          report={{
            summary,
            experienceHighlights: bullets,
            optimizedSkills: skills,
          }}
        />
      </div>
    </div>
  );
}

function ProcessingCard() {
  const steps = [
    {
      label: "Reading resume context",
      description: "Reviewing experience, skills, and career history",
      state: "complete",
    },
    {
      label: "Matching ATS keywords",
      description: "Comparing your profile with the target role",
      state: "complete",
    },
    {
      label: "Rewriting experience",
      description: "Strengthening impact, clarity, and relevance",
      state: "active",
    },
    {
      label: "Preparing application assets",
      description: "Building your cover letter and interview material",
      state: "pending",
    },
  ] as const;

  return (
    <section className="mt-5 overflow-hidden rounded-[1.35rem] border border-[#477DB8]/20 bg-white">
      <div className="border-b border-[#D7E3F0] bg-[#477DB8]/[0.055] px-4 py-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#477DB8]/20 bg-[#477DB8]/10 text-[#35699F]">
              <ProcessingIcon />
            </span>

            <div>
              <p className="text-sm font-medium text-[#26364B]">
                Building your targeted application
              </p>

              <p className="mt-1 text-xs leading-5 text-[#617187]">
                OffernHire is aligning your resume with the selected role.
              </p>
            </div>
          </div>

          <span className="rounded-full border border-[#477DB8]/20 bg-[#477DB8]/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#35699F]">
            Processing
          </span>
        </div>

        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#F5F8FC]">
          <div className="h-full w-3/4 animate-pulse rounded-full bg-[#477DB8]" />
        </div>
      </div>

      <div className="space-y-1 p-3">
        {steps.map((step) => {
          const complete = step.state === "complete";
          const active = step.state === "active";

          return (
            <div
              key={step.label}
              className={`flex gap-3 rounded-xl border px-3 py-3 transition ${
                active
                  ? "border-[#477DB8]/20 bg-[#477DB8]/[0.045]"
                  : "border-transparent bg-transparent"
              }`}
            >
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                  complete
                    ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-400"
                    : active
                    ? "border-[#477DB8]/30 bg-[#477DB8]/10 text-[#35699F]"
                    : "border-[#D7E3F0] bg-[#F5F8FC] text-[#617187]"
                }`}
              >
                {complete ? (
                  <CheckStepIcon />
                ) : active ? (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-[#35699F]" />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-zinc-800" />
                )}
              </span>

              <div>
                <p
                  className={`text-xs font-medium ${
                    complete || active
                      ? "text-[#26364B]"
                      : "text-[#8492A5]"
                  }`}
                >
                  {step.label}
                </p>

                <p className="mt-1 text-[11px] leading-5 text-[#8492A5]">
                  {step.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ProcessingIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4 animate-spin motion-reduce:animate-none"
      aria-hidden="true"
    >
      <path
        d="M21 12a9 9 0 1 1-3-6.7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CheckStepIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-3.5 w-3.5"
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

function PanelButton({
  active,
  label,
  description,
  icon,
  onClick,
}: {
  active: boolean;
  label: string;
  description: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
        active
          ? "border-[#477DB8]/40 bg-[#477DB8]/10"
          : "border-transparent hover:border-[#D7E3F0] hover:bg-white/5"
      }`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
          active
            ? "bg-[#477DB8] text-white"
            : "bg-[#F5F8FC] text-[#617187]"
        }`}
      >
        {icon}
      </span>

      <span className="min-w-0">
        <span className="block text-sm font-medium text-[#26364B]">
          {label}
        </span>

        <span className="mt-1 block truncate text-xs text-[#617187]">
          {description}
        </span>
      </span>
    </button>
  );
}

function StatusMetric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "orange" | "green" | "neutral";
}) {
  const toneClasses = {
    orange:
      "border-[#477DB8]/25 bg-[#477DB8]/10 text-[#35699F]",
    green:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
    neutral:
      "border-[#D7E3F0] bg-[#F5F8FC] text-[#26364B]",
  };

  return (
    <div
      className={`rounded-xl border px-4 py-2.5 ${toneClasses[tone]}`}
    >
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] opacity-60">
        {label}
      </p>

      <p className="mt-1 text-sm font-semibold">{value}</p>
    </div>
  );
}

function MetricCard({
  label,
  value,
  description,
}: {
  label: string;
  value: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-[#D7E3F0] bg-white p-4">
      <p className="text-xs font-medium text-[#617187]">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-[#26364B]">{value}</p>
      <p className="mt-1 text-xs text-[#617187]">{description}</p>
    </div>
  );
}

function ActionButton({
  label,
  icon,
  onClick,
  variant,
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  variant: "primary" | "secondary";
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
        variant === "primary"
          ? "bg-[#477DB8] text-white hover:bg-[#35699F]"
          : "border border-[#D7E3F0] bg-[#F5F8FC] text-[#26364B] hover:border-zinc-600 hover:text-[#26364B]"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="mt-8 flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#D7E3F0] bg-[#F5F8FC] p-10 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D7E3F0] bg-white text-[#617187]">
        {icon}
      </div>

      <h3 className="mt-5 text-lg font-medium text-[#26364B]">
        {title}
      </h3>

      <p className="mt-2 max-w-md text-sm leading-6 text-[#617187]">
        {description}
      </p>
    </div>
  );
}

function SparkIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path
        d="m12 3 1.4 4.1L17.5 8.5l-4.1 1.4L12 14l-1.4-4.1-4.1-1.4 4.1-1.4L12 3Zm6 10 .8 2.2L21 16l-2.2.8L18 19l-.8-2.2L15 16l2.2-.8L18 13Z"
        stroke="currentColor"
        strokeWidth="1.5"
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
      className="h-5 w-5"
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

function LetterIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path
        d="M4 6h16v12H4V6Zm0 1 8 6 8-6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function InterviewIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path
        d="M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8.5 4.5L19 18l4-4M2 21c.7-4 2.7-6 6-6 2.2 0 3.9.9 5 2.7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path
        d="M9 8h10v12H9V8Zm-4 8H4V4h10v1"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PrintIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path
        d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v7H7v-7Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path
        d="M12 3v12m0 0-4-4m4 4 4-4M5 19h14"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SpinnerIcon() {
  return (
    <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
  );
}