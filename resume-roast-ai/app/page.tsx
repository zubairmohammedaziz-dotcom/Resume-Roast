"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { signIn, useSession } from "next-auth/react";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import FeatureGrid from "../components/FeatureGrid";
import Pricing from "../components/Pricing";
import ProUpgradeModal from "../components/ProUpgradeModal";
import Footer from "../components/Footer";
const JobMatches = dynamic(() => import("../components/JobMatches"), {
  loading: () => <div className="min-h-40 animate-pulse rounded-2xl bg-[#EAF3FF]" />,
});

const TailorResume = dynamic(() => import("../components/TailorResume"), {
  loading: () => <div className="min-h-40 animate-pulse rounded-2xl bg-[#EAF3FF]" />,
});
import type { JobMatch, Report } from "../types/report";
import { limitJobMatches } from "../lib/freeLimits";
import { supabase } from "../lib/supabase";

type SearchCountry = "in" | "gb" | "ca" | "sg" | "au" | "us" | "de" | "nl";

const SEARCH_COUNTRY_OPTIONS: { code: SearchCountry; name: string }[] = [
  { code: "in", name: "India" },
  { code: "gb", name: "United Kingdom" },
  { code: "ca", name: "Canada" },
  { code: "sg", name: "Singapore" },
  { code: "au", name: "Australia" },
  { code: "us", name: "United States" },
  { code: "de", name: "Germany" },
  { code: "nl", name: "Netherlands" },
];

type WorkspaceTab = "overview" | "jobs" | "tailor";

type SelectedJob = JobMatch & {
  url?: string;
  source?: string;
  postedAt?: string;
  employmentType?: string;
  isLive?: boolean;
  description?: string;
  tailoringBrief: string;
};

type AnalyticsParameters = Record<
  string,
  string | number | boolean
>;

type AnalyticsWindow = typeof window & {
  gtag?: (
    command: "event",
    eventName: string,
    parameters?: AnalyticsParameters
  ) => void;
  dataLayer?: unknown[];
};

function trackEvent(
  eventName: string,
  parameters: AnalyticsParameters = {}
) {
  try {
    if (typeof window === "undefined") return;

    const analyticsWindow = window as AnalyticsWindow;

    if (typeof analyticsWindow.gtag === "function") {
      analyticsWindow.gtag("event", eventName, parameters);
      return;
    }

    analyticsWindow.dataLayer = analyticsWindow.dataLayer || [];
    analyticsWindow.dataLayer.push({
      event: eventName,
      ...parameters,
    });
  } catch (error) {
    console.warn("[Analytics] Event tracking failed:", error);
  }
}

type AnalysisStage =
  | "idle"
  | "uploading"
  | "extracting"
  | "evaluating"
  | "matching"
  | "complete";

const workspaceTabs: {
  id: WorkspaceTab;
  number: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}[] = [
  {
    id: "overview",
    number: "01",
    title: "Analysis",
    description: "Scores and recruiter feedback",
    icon: <AnalysisIcon />,
  },
  {
    id: "jobs",
    number: "02",
    title: "Job matches",
    description: "Select your target role",
    icon: <BriefcaseIcon />,
  },
  {
    id: "tailor",
    number: "03",
    title: "Tailor and download",
    description: "Create your final application",
    icon: <DocumentIcon />,
  },
];

export default function Home() {
  const { data: session, status: authStatus } = useSession();
  const [jobRecommendations, setJobRecommendations] = useState<JobMatch[]>([]);
  const [selectedJob, setSelectedJob] = useState<SelectedJob | null>(null);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const [report, setReport] = useState<Report | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("overview");
  const [analysisStage, setAnalysisStage] =
    useState<AnalysisStage>("idle");
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<SearchCountry>("in");
  const [countryReady, setCountryReady] = useState(false);

  useEffect(() => {
    try {
      const savedCountry = window.localStorage.getItem("offernhire_search_country");
      if (SEARCH_COUNTRY_OPTIONS.some((item) => item.code === savedCountry)) {
        setSelectedCountry(savedCountry as SearchCountry);
      }
    } catch {
      // Keep India as the default.
    }
    setCountryReady(true);
  }, []);

  useEffect(() => {
    if (!countryReady) return;
    try {
      window.localStorage.setItem("offernhire_search_country", selectedCountry);
    } catch {
      // Keep the current session selection.
    }
  }, [countryReady, selectedCountry]);

  // Pro-only automatic retrieval of the latest saved resume for job matching.
  useEffect(() => {
    if (!countryReady) return;
    if (authStatus === "loading") {
    setStatus("Checking your sign-in session. Please wait a moment and try again.");
    return;
  }

    const params = new URLSearchParams(window.location.search);
    if (params.get("action") !== "find-jobs") return;

    if (authStatus !== "authenticated") {
      void signIn("google", { callbackUrl: "/?action=find-jobs" });
      return;
    }

    window.history.replaceState(
      {},
      "",
      window.location.pathname + window.location.hash
    );

    async function loadSavedReportAndFindJobs() {
      setStatus("Verifying your Pro access...");
      setJobsLoading(true);
      setActiveTab("jobs");

      try {
        const savedResumeResponse = await fetch("/api/jobs/saved-resume", {
          credentials: "include",
          cache: "no-store",
        });

        if (savedResumeResponse.status === 403) {
          const accessError = await savedResumeResponse.json();

          if (accessError.code === "PRO_REQUIRED") {
            window.location.replace("/#resume-analyzer");
            return;
          }
        }

        if (savedResumeResponse.status === 404) {
          setStatus("No saved resume analysis was found. Please browse or upload your resume first.");
          return;
        }

        if (!savedResumeResponse.ok) {
          throw new Error("Unable to retrieve your saved resume.");
        }

        const savedResumeData = await savedResumeResponse.json();
        const savedReport = savedResumeData.savedReport;

        if (!savedReport?.report) {
          setStatus("No saved resume analysis was found. Please analyze your resume first.");
          return;
        }

        const savedReportData = savedReport.report;
        setReport(savedReportData);
        setAnalysisStage("matching");
        setStatus("Finding jobs based on your saved resume...");

        const response = await fetch("/api/jobs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ report: savedReportData, country: selectedCountry }),
        });

        if (!response.ok) {
          throw new Error("Job matching request failed.");
        }

        const jobs = await response.json();

        if (!Array.isArray(jobs)) {
          throw new Error("Unexpected job matching response.");
        }

        setJobRecommendations(jobs);
        setAnalysisStage("complete");
        setStatus(
          jobs.length > 0
            ? `${jobs.length} matching opportunities found.`
            : "No matching opportunities found right now. Please try again later."
        );

        trackEvent("job_matches_generated", {
          job_matches_count: jobs.length,
          source: "saved_resume",
        });
      } catch (error) {
        console.error("Saved resume job matching failed:", error);
        setStatus("Unable to generate job matches right now. Please try again.");
      } finally {
        setJobsLoading(false);
      }
    }

    void loadSavedReportAndFindJobs();
  }, [authStatus, countryReady, selectedCountry]);

  useEffect(() => {
    const sections = [
      {
        id: "resume-analyzer",
        eventName: "resume_analyzer_viewed",
      },
      {
        id: "pricing",
        eventName: "pricing_viewed",
      },
    ];

    const observedEvents = new Set<string>();

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }

          const section = sections.find(
            (item) => item.id === entry.target.id
          );

          if (
            !section ||
            observedEvents.has(section.eventName)
          ) {
            return;
          }

          observedEvents.add(section.eventName);

          trackEvent(section.eventName, {
            page_path: window.location.pathname,
          });

          observer.unobserve(entry.target);
        });
      },
      {
        threshold: 0.35,
      }
    );

    sections.forEach((section) => {
      const element = document.getElementById(section.id);

      if (element) {
        observer.observe(element);
      }
    });

    return () => {
      observer.disconnect();
    };
  }, [report]);

  const displayedJobs = useMemo<JobMatch[]>(() => {
    if (jobRecommendations.length > 0) {
      return jobRecommendations;
    }

    return report?.jobMatches || [];
  }, [jobRecommendations, report]);


/**
 * Uploads a resume using XHR so mobile browsers expose upload progress and
 * distinct network/timeout/abort failures. Keep FormData's Content-Type
 * browser-generated (including its multipart boundary).
 */
async function uploadResumeWithFetch(
  url: string,
  formData: FormData
): Promise<{ status: number; ok: boolean; text: string }> {
  const response = await fetch(url, {
    method: "POST",
    body: formData,
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
  });

  return {
    status: response.status,
    ok: response.ok,
    text: await response.text(),
  };
}

async function handleAnalyze() {

  if (authStatus === "loading") {
    setStatus("Still checking your sign-in session. Please refresh and try again.");
    return;
  }

  if (!session) {
    setStatus("Your session is not authenticated. Please sign in again.");
    await signIn("google", {
      callbackUrl: window.location.href,
    });
    return;
  }

  if (!selectedFile) {
    setStatus("Upload a resume before starting the analysis.");
    return;
  }

  const resumeFile = selectedFile;

  const extension = resumeFile.name.split(".").pop()?.toLowerCase();
  if (!["pdf", "docx"].includes(extension || "")) {
    setStatus("Please upload a PDF or DOCX resume.");
    return;
  }

  if (resumeFile.size <= 0 || resumeFile.size > 10 * 1024 * 1024) {
    setStatus("Your resume must be 10 MB or smaller. Please upload a smaller file.");
    return;
  }


  trackEvent("analysis_started", {
    file_type: selectedFile.name.split(".").pop()?.toLowerCase() || "unknown",
    file_size_kb: Math.round(selectedFile.size / 1024),
  });

  const progressTimers: number[] = [];
  let failureStage = "initialization";

  try {
    setIsLoading(true);
    setReport(null);
    setJobRecommendations([]);
    setActiveTab("overview");

    setAnalysisStage("uploading");
    setStatus("Uploading your resume...");

    setStatus("Uploading your resume securely and starting analysis...");

    // Step 1: Upload the original file through our own server.
    // This avoids direct browser-to-Supabase uploads on Android/Drive providers.
    failureStage = "uploading resume to OffernHire server";

    const formData = new FormData();
    formData.append("file", resumeFile, resumeFile.name);

    const uploadResponse = await fetch("/api/analyze/upload", {
      method: "POST",
      credentials: "include",
      headers: { Accept: "application/json" },
      body: formData,
      cache: "no-store",
    });

    const uploadResponseText = await uploadResponse.text();
    let uploadData;

    try {
      uploadData = uploadResponseText ? JSON.parse(uploadResponseText) : {};
    } catch {
      throw new Error("The upload server returned an unreadable response.");
    }

    if (!uploadResponse.ok || !uploadData.success || !uploadData.path) {
      throw new Error(
        uploadData.message || "Unable to upload your resume. Please try again."
      );
    }

    // Step 2: Ask the existing analysis API to process the stored resume.
    setStatus("Resume uploaded. Starting analysis...");

    failureStage = "starting resume analysis";
    // Step 3: Ask the existing analysis API to process the stored resume.
    setStatus("Resume uploaded. Starting analysis...");

    failureStage = "starting resume analysis";
    const response = await fetch("/api/analyze", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        path: uploadData.path,
        fileName: resumeFile.name,
      }),
      cache: "no-store",
    });

    const responseText = await response.text();
    let data;

    try {
      data = responseText ? JSON.parse(responseText) : {};
    } catch {
      data = {
        success: false,
        message: response.status === 413
          ? "Your resume is too large. Please upload a file under 10 MB."
          : "The server returned an unreadable response. Please try again.",
      };
    }

    if (!response.ok || !data.success) {
      trackEvent("analysis_failed", {
        failure_type: "api_response",
        status_code: response.status,
      });

      setAnalysisStage("idle");

      if (response.status === 401) {
        setStatus("Your session has expired. Please sign in again.");
        await signIn("google");
        return;
      }

      if (data.code === "FREE_ANALYSIS_USED") {
        setUpgradeModalOpen(true);
        setStatus(data.message || "Upgrade to Pro for unlimited analyses.");
        return;
      }

      setStatus(data.message || "Resume analysis failed.");
      return;
    }

    const reportData: Report = {
      success: true,
      message: data.message || "Resume analyzed successfully.",
      fileName: data.fileName || resumeFile.name,

      candidateName:
        typeof data.candidateName === "string"
          ? data.candidateName.trim()
          : "",

      headline:
        typeof data.headline === "string"
          ? data.headline.trim()
          : "Professional Candidate",

      contact:
        data.contact && typeof data.contact === "object"
          ? {
              email:
                typeof data.contact.email === "string"
                  ? data.contact.email.trim()
                  : "",
              phone:
                typeof data.contact.phone === "string"
                  ? data.contact.phone.trim()
                  : "",
              location:
                typeof data.contact.location === "string"
                  ? data.contact.location.trim()
                  : "",
              linkedin:
                typeof data.contact.linkedin === "string"
                  ? data.contact.linkedin.trim()
                  : "",
            }
          : {
              email: "",
              phone: "",
              location: "",
              linkedin: "",
            },

      atsScore: Number(data.atsScore) || 0,
      recruiterScore: Number(data.recruiterScore) || 0,
      hiringProbability: data.hiringProbability || "Medium",
      roast: data.roast || "No recruiter feedback generated.",

      strengths: Array.isArray(data.strengths)
        ? data.strengths
        : [],

      weaknesses: Array.isArray(data.weaknesses)
        ? data.weaknesses
        : [],

      missingKeywords: Array.isArray(data.missingKeywords)
        ? data.missingKeywords
        : [],

      improvedSummary:
        data.improvedSummary || "No improved summary generated.",

      rewrittenBullets: Array.isArray(data.rewrittenBullets)
        ? data.rewrittenBullets
        : [],

      optimizedSkills: Array.isArray(data.optimizedSkills)
        ? data.optimizedSkills
        : [],

      interviewQuestions: Array.isArray(data.interviewQuestions)
        ? data.interviewQuestions
        : [],

      experience: Array.isArray(data.experience)
        ? data.experience
        : [],

      education: Array.isArray(data.education)
        ? data.education
        : [],

      certifications: Array.isArray(data.certifications)
        ? data.certifications
        : [],

      projects: Array.isArray(data.projects)
        ? data.projects
        : [],

      jobMatches: Array.isArray(data.jobMatches)
        ? limitJobMatches(data.jobMatches)
        : [],
    };

    setReport(reportData);
    saveReport(reportData, resumeFile.name);

    setAnalysisStage("matching");
    setStatus("Finding relevant opportunities...");
    setJobsLoading(true);

    try {
      const jobsResponse = await fetch("/api/jobs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          report: reportData,
          country: selectedCountry,
        }),
      });

      const jobs = await jobsResponse.json();

      if (Array.isArray(jobs)) {
        setJobRecommendations(jobs);

        trackEvent("job_matches_generated", {
          job_matches_count: jobs.length,
        });
      }
    } catch (error) {
      console.error("Job recommendation error:", error);
    } finally {
      setJobsLoading(false);
    }

    setAnalysisStage("complete");
    setStatus("Analysis complete.");

    trackEvent("analysis_completed", {
      ats_score: reportData.atsScore,
      recruiter_score: reportData.recruiterScore,
      hiring_probability: reportData.hiringProbability,
      job_matches_count: reportData.jobMatches.length,
    });

    if (data.showUpgradePrompt === true) {
      setUpgradeModalOpen(true);
    }
  } catch (error) {
    console.error("[ANALYZE FRONTEND FAILURE]", {
      error,
      message: error instanceof Error ? error.message : String(error),
      name: error instanceof Error ? error.name : typeof error,
      timestamp: new Date().toISOString(),
    });

    trackEvent("analysis_failed", {
      failure_type: error instanceof Error ? error.name : "unknown_error",
    });

    setAnalysisStage("idle");
    setStatus(
      error instanceof Error
        ? `Analysis failed during ${failureStage}: ${error.message}`
        : `Analysis failed during ${failureStage}. Check browser console for details.`
    );
  } finally {
    progressTimers.forEach((timer) => window.clearTimeout(timer));
    setIsLoading(false);
  }
}


  function saveReport(reportData: Report, resumeName: string) {
    try {
      const savedReports = JSON.parse(
        localStorage.getItem("resumeReports") || "[]"
      );

      const newSavedReport = {
        id: Date.now().toString(),
        resumeName,
        createdAt: new Date().toISOString(),
        report: reportData,
      };

      localStorage.setItem(
        "resumeReports",
        JSON.stringify([newSavedReport, ...savedReports])
      );

      void fetch("/api/dashboard/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "report",
          ...newSavedReport,
        }),
      }).catch((error) =>
        console.error("Resume report cloud sync failed:", error)
      );
    } catch (error) {
      console.error("Unable to save report locally:", error);
    }
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied to clipboard.");
    } catch {
      setStatus("Unable to copy. Please try again.");
    }
  }

  function changeWorkspaceTab(tab: WorkspaceTab) {
    setActiveTab(tab);

    const eventByTab: Record<WorkspaceTab, string> = {
      overview: "analysis_results_viewed",
      jobs: "job_matches_viewed",
      tailor: "tailor_started",
    };

    trackEvent(eventByTab[tab], {
      workspace_tab: tab,
    });

    window.setTimeout(() => {
      document.getElementById("workspace-main")?.focus();
    }, 50);
  }

  function prepareSelectedJob(
    job: JobMatch & {
      url?: string;
      source?: string;
      postedAt?: string;
      employmentType?: string;
      isLive?: boolean;
      description?: string;
    },
    brief: string
  ) {
    setSelectedJob({ ...job, tailoringBrief: brief });
    changeWorkspaceTab("tailor");
  }

  async function applyToSelectedJob() {
    if (!selectedJob?.url) {
      setStatus("Application URL is unavailable for this opportunity.");
      return;
    }

    const applicationTab = window.open("about:blank", "_blank");
    if (!applicationTab) {
      setStatus("Please allow pop-ups for OffernHire and try again.");
      return;
    }

    try {
      const response = await fetch("/api/dashboard/applications", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          job: {
            company: selectedJob.company,
            role: selectedJob.role,
            location: selectedJob.location,
            salary: selectedJob.salary,
            url: selectedJob.url,
            match: selectedJob.match,
            source: selectedJob.source,
          },
          status: "started",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        applicationTab.close();
        setStatus(data.error || "Unable to save this opportunity.");
        return;
      }

      setStatus(
        data.duplicate
          ? "This opportunity is already in your application tracker."
          : "Application started and saved to your tracker."
      );
      applicationTab.location.href = selectedJob.url;
    } catch {
      applicationTab.close();
      setStatus("Unable to save this opportunity. Please try again.");
    }
  }

  function startNewAnalysis() {
    trackEvent("new_analysis_started", {
      source: "workspace",
    });

    setSelectedFile(null);
    setReport(null);
    setJobRecommendations([]);
    setStatus("");
    setActiveTab("overview");
    setAnalysisStage("idle");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  if (!report) {
    return (
      <main className="min-h-screen bg-[#F5F8FC] text-[#26364B]">
        <Navbar />

        <div className="mx-auto max-w-[1480px] px-4 pb-12 pt-5 sm:px-6 lg:px-8">
          <Hero />

          <div className="mx-auto mt-6 max-w-6xl rounded-2xl border border-[#D7E3F0] bg-white p-4 shadow-sm sm:p-5">
            <label htmlFor="search-country" className="mb-2 block text-sm font-semibold text-[#26364B]">
              Where do you want to work?
            </label>
            <select
              id="search-country"
              value={selectedCountry}
              onChange={(event) => setSelectedCountry(event.target.value as SearchCountry)}
              className="h-12 w-full rounded-xl border border-[#D7E3F0] bg-[#F5F8FC] px-4 text-sm text-[#26364B] outline-none focus:border-[#477DB8] focus:ring-2 focus:ring-[#477DB8]/20 sm:max-w-md"
            >
              {SEARCH_COUNTRY_OPTIONS.map((country) => (
                <option key={country.code} value={country.code}>{country.name}</option>
              ))}
            </select>
            <p className="mt-2 text-xs text-[#617187]">
              Job opportunities will be searched for this country.
            </p>
          </div>

          <UploadWorkspace
            selectedFile={selectedFile}
            status={status}
            isLoading={isLoading}
            analysisStage={analysisStage}
            onFileChange={(file) => {
              setSelectedFile(file);
              setStatus("Resume uploaded. Ready to analyze.");
              setJobRecommendations([]);
              setAnalysisStage("idle");

              trackEvent("resume_uploaded", {
                file_type: file.name.split(".").pop()?.toLowerCase() || "unknown",
                file_size_kb: Math.round(file.size / 1024),
              });
            }}
            onRemoveFile={() => {
              setSelectedFile(null);
              setStatus("");
              setAnalysisStage("idle");
            }}
            onAnalyze={handleAnalyze}
          />

          <FeatureGrid />
          <Pricing />
          <Footer />
        </div>

        <ProUpgradeModal
          open={upgradeModalOpen}
          onClose={() => setUpgradeModalOpen(false)}
        />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5F8FC] text-[#26364B]">
      <Navbar />

      <div className="mx-auto max-w-[1720px] px-3 pb-8 pt-4 sm:px-5 lg:px-7">
        <section
          id="career-workspace"
          className="overflow-hidden rounded-[1.75rem] border border-[#D7E3F0] bg-white shadow-[0_28px_100px_rgba(0,0,0,0.42)]"
        >
          <WorkspaceTopbar
            report={report}
            activeTab={activeTab}
            onStartOver={startNewAnalysis}
          />

          <div className="grid min-h-[calc(100vh-145px)] lg:grid-cols-[280px_minmax(0,1fr)]">
            <WorkspaceSidebar
              report={report}
              activeTab={activeTab}
              jobsCount={displayedJobs.length}
              onTabChange={changeWorkspaceTab}
              onStartOver={startNewAnalysis}
            />

            <section
              id="workspace-main"
              tabIndex={-1}
              aria-live="polite"
              className="min-w-0 bg-[#F5F8FC] outline-none"
            >
              <div
                id="overview-panel"
                role="tabpanel"
                aria-labelledby="overview-tab"
                hidden={activeTab !== "overview"}
                className="p-4 sm:p-6 xl:p-8"
              >
                <OverviewWorkspace
                  report={report}
                  copyText={copyText}
                  status={status}
                  onContinue={() => changeWorkspaceTab("jobs")}
                />
              </div>

              <div
                id="jobs-panel"
                role="tabpanel"
                aria-labelledby="jobs-tab"
                hidden={activeTab !== "jobs"}
                className="p-4 sm:p-6 xl:p-8"
              >
                <JobsWorkspace
                  jobs={displayedJobs}
                  loading={jobsLoading}
                  onContinue={() => changeWorkspaceTab("tailor")}
                  onPrepareJob={prepareSelectedJob}
                />
              </div>

              <div
                id="tailor-panel"
                role="tabpanel"
                aria-labelledby="tailor-tab"
                hidden={activeTab !== "tailor"}
                className="p-3 sm:p-5 xl:p-6"
              >
                <TailorResume
                  report={report}
                  job={selectedJob}
                  onApply={applyToSelectedJob}
                />
              </div>
            </section>
          </div>
        </section>
      </div>

      <Pricing checkoutOnly />

      <ProUpgradeModal
        open={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
      />
    </main>
  );
}

function UploadWorkspace({
  selectedFile,
  status,
  isLoading,
  analysisStage,
  onFileChange,
  onRemoveFile,
  onAnalyze,
}: {
  selectedFile: File | null;
  status: string;
  isLoading: boolean;
  analysisStage: AnalysisStage;
  onFileChange: (file: File) => void;
  onRemoveFile: () => void;
  onAnalyze: () => void;
}) {
  return (
    <section
      id="resume-analyzer"
      className="mx-auto mt-8 max-w-6xl overflow-hidden sm:mt-20 rounded-[2rem] border border-[#D7E3F0] bg-white shadow-[0_28px_90px_rgba(0,0,0,0.35)]"
    >
      <div className="grid min-w-0 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="relative min-w-0 overflow-hidden border-b border-[#D7E3F0] p-4 sm:p-8 lg:border-b-0 lg:border-r lg:p-12">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(249,115,22,0.13),transparent_46%)]" />

          <div className="relative">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#477DB8]">
              Resume intelligence
            </p>

            <h2 className="mt-4 max-w-lg text-2xl font-semibold leading-tight tracking-[-0.04em] text-[#26364B] sm:mt-5 sm:text-4xl md:text-5xl">
              Build an application recruiters understand.
            </h2>

            <p className="mt-6 max-w-lg text-sm leading-7 text-[#617187]">
              Upload once and move through one guided workflow—from resume
              analysis to a targeted application.
            </p>

            <div className="mt-6 space-y-3 sm:mt-10">
              <ProcessItem
                number="01"
                title="Analyze"
                description="ATS score and recruiter feedback"
              />

              <ProcessItem
                number="02"
                title="Discover"
                description="Roles aligned with your profile"
              />

              <ProcessItem
                number="03"
                title="Tailor"
                description="A targeted resume ready to submit"
              />
            </div>

            <div className="mt-6 flex items-start gap-2 text-xs leading-5 text-[#617187] sm:mt-10">
              <ShieldIcon />
              Your document is used only to generate your analysis.
            </div>
          </div>
        </div>

        <div className="min-w-0 p-4 sm:p-8 lg:p-12">
          {!selectedFile ? (
            <label className="group flex min-h-[260px] cursor-pointer sm:min-h-[360px] flex-col items-center justify-center rounded-[1.6rem] border border-dashed border-[#D7E3F0] bg-[#F5F8FC] px-6 text-center transition duration-200 hover:border-[#477DB8] hover:bg-[#EAF3FF]">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D7E3F0] bg-[#EAF3FF] text-[#477DB8]">
                <UploadIcon />
              </div>

              <h3 className="mt-6 text-lg font-semibold text-[#26364B]">
                Choose your resume
              </h3>

              <p className="mt-2 text-sm text-[#617187]">
                Drag and drop or browse from your device
              </p>

              <span className="mt-6 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black transition group-hover:bg-[#35699F]">
                Browse files
              </span>

              <p className="mt-5 text-xs text-[#617187]">
                PDF or DOCX · Maximum 10 MB
              </p>

              <input
                type="file"
                accept=".pdf,.docx"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];

                  if (file) {
                    onFileChange(file);
                  }
                }}
              />
            </label>
          ) : (
            <div>
              <div className="rounded-[1.5rem] border border-emerald-500/20 bg-emerald-500/[0.04] p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
                      <DocumentSmallIcon />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#26364B]">
                        {selectedFile.name}
                      </p>

                      <p className="mt-1 text-xs text-[#617187]">
                        {formatFileSize(selectedFile.size)} · Ready to analyze
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onRemoveFile}
                    disabled={isLoading}
                    className="rounded-lg border border-[#D7E3F0] px-3 py-2 text-xs font-medium text-[#617187] transition hover:border-[#8492A5] hover:text-[#35699F] disabled:opacity-40"
                  >
                    Remove
                  </button>
                </div>
              </div>

              {isLoading && (
                <AnalysisProgress stage={analysisStage} />
              )}

              <button
                type="button"
                onClick={onAnalyze}
                disabled={isLoading}
                className="mt-5 flex min-h-14 w-full touch-manipulation items-center justify-center gap-2 rounded-xl bg-[#477DB8] px-5 py-4 text-base font-semibold text-white transition hover:bg-[#35699F] focus:outline-none focus:ring-2 focus:ring-[#477DB8]/60 focus:ring-offset-2 focus:ring-offset-[#F5F8FC] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <LoadingSpinner />
                    Analyzing resume
                  </>
                ) : (
                  <>
                    Analyze resume
                    <ArrowRightIcon />
                  </>
                )}
              </button>
            </div>
          )}

          {status && !isLoading && (
            <p role="status" className="mt-4 break-words px-2 text-center text-sm leading-6 text-[#617187]">
              {status}
            </p>
          )}

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <TrustMetric label="ATS analysis" />
            <TrustMetric label="Job matching" />
            <TrustMetric label="Targeted rewrite" />
          </div>
        </div>
      </div>
    </section>
  );
}

function WorkspaceTopbar({
  report,
  activeTab,
  onStartOver,
}: {
  report: Report;
  activeTab: WorkspaceTab;
  onStartOver: () => void;
}) {
  const activeLabel =
    workspaceTabs.find((tab) => tab.id === activeTab)?.title ||
    "Analysis";

  return (
    <header className="flex min-h-[76px] flex-col justify-between gap-4 border-b border-[#D7E3F0] bg-white px-5 py-4 sm:flex-row sm:items-center lg:px-7">
      <div className="flex min-w-0 items-center gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#B9D0E8] bg-[#EAF3FF] text-sm font-semibold text-[#35699F]">
          {getInitials(report.candidateName || "Resume")}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-semibold text-[#26364B]">
              {report.candidateName || "Resume analysis"}
            </p>

            <span className="hidden text-[#617187] sm:inline">/</span>

            <p className="hidden text-xs text-[#617187] sm:block">
              {activeLabel}
            </p>
          </div>

          <p className="mt-1 truncate text-xs text-[#617187]">
            {report.fileName}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge label="Analysis complete" />

        <button
          type="button"
          onClick={onStartOver}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D7E3F0] bg-[#F5F8FC] px-4 py-2.5 text-xs font-medium text-[#617187] transition hover:border-[#8492A5] hover:text-[#35699F]"
        >
          <RefreshIcon />
          New analysis
        </button>
      </div>
    </header>
  );
}

function WorkspaceSidebar({
  report,
  activeTab,
  jobsCount,
  onTabChange,
  onStartOver,
}: {
  report: Report;
  activeTab: WorkspaceTab;
  jobsCount: number;
  onTabChange: (tab: WorkspaceTab) => void;
  onStartOver: () => void;
}) {
  return (
    <aside className="border-b border-[#D7E3F0] bg-white p-4 lg:border-b-0 lg:border-r lg:p-5">
      <div
        role="tablist"
        aria-label="Resume workflow"
        className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1"
      >
        {workspaceTabs.map((tab) => {
          const active = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              id={`${tab.id}-tab`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`${tab.id}-panel`}
              tabIndex={active ? 0 : -1}
              onClick={() => onTabChange(tab.id)}
              className={`group flex items-center gap-3 rounded-xl border p-3 text-left outline-none transition focus:ring-2 focus:ring-[#477DB8]/50 ${
                active
                  ? "border-[#B9D0E8] bg-[#EAF3FF]"
                  : "border-transparent hover:border-[#D7E3F0] hover:bg-white/[0.025]"
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                  active
                    ? "bg-[#477DB8] text-[#26364B]"
                    : "border border-[#D7E3F0] bg-[#F5F8FC] text-[#617187] group-hover:text-[#617187]"
                }`}
              >
                {tab.icon}
              </span>

              <span className="min-w-0">
                <span className="block text-sm font-medium text-[#26364B]">
                  {tab.title}
                </span>

                <span className="mt-1 block truncate text-[11px] text-[#617187]">
                  {tab.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 hidden border-t border-[#D7E3F0] pt-5 lg:block">
        <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#617187]">
          Resume health
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <SidebarMetric
            label="ATS"
            value={`${report.atsScore}`}
          />

          <SidebarMetric
            label="Recruiter"
            value={`${report.recruiterScore}`}
          />
        </div>

        <div className="mt-2 rounded-xl border border-[#D7E3F0] bg-[#F5F8FC] p-3">
          <p className="text-[10px] text-[#617187]">Job matches</p>
          <p className="mt-1 text-lg font-semibold text-[#26364B]">
            {jobsCount}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onStartOver}
        className="mt-5 hidden w-full items-center justify-center gap-2 rounded-xl border border-[#D7E3F0] px-4 py-2.5 text-xs font-medium text-[#617187] transition hover:border-[#8492A5] hover:text-[#35699F] lg:flex"
      >
        <RefreshIcon />
        Analyze another resume
      </button>
    </aside>
  );
}

function OverviewWorkspace({
  report,
  copyText,
  status,
  onContinue,
}: {
  report: Report;
  copyText: (text: string) => void;
  status: string;
  onContinue: () => void;
}) {
  return (
    <div className="mx-auto max-w-[1320px]">
      <WorkspacePageHeader
        eyebrow="Resume analysis"
        title="Your application health"
        description="Understand what is working, what needs attention and what to improve before applying."
        action={
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#477DB8] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#35699F]"
          >
            View job matches
            <ArrowRightIcon />
          </button>
        }
      />

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <PrimaryScoreCard
          label="ATS score"
          value={report.atsScore}
          description="Estimated system compatibility"
        />

        <PrimaryScoreCard
          label="Recruiter score"
          value={report.recruiterScore}
          description="Clarity and recruiter appeal"
        />

        <ProbabilityCard value={report.hiringProbability} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[0.72fr_1.28fr]">
        <div className="space-y-4">
          <CompactListCard
            title="Strongest signals"
            items={report.strengths}
            tone="positive"
          />

          <CompactListCard
            title="Priority improvements"
            items={report.weaknesses}
            tone="warning"
          />
        </div>

        <div className="space-y-4">
          <ContentCard
            eyebrow="Recruiter verdict"
            title="What needs attention"
            icon={<VerdictIcon />}
          >
            <p className="text-sm leading-7 text-[#617187]">
              {report.roast}
            </p>
          </ContentCard>

          <ContentCard
            eyebrow="Suggested rewrite"
            title="Professional summary"
            action={
              <button
                type="button"
                onClick={() => copyText(report.improvedSummary)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#D7E3F0] px-3 py-2 text-xs font-medium text-[#617187] transition hover:border-[#8492A5] hover:text-[#35699F]"
              >
                <CopyIcon />
                Copy
              </button>
            }
          >
            <p className="text-sm leading-7 text-[#617187]">
              {report.improvedSummary}
            </p>
          </ContentCard>

          <ContentCard
            eyebrow="Targeting gaps"
            title="Missing keywords"
          >
            <div className="flex flex-wrap gap-2">
              {report.missingKeywords.length > 0 ? (
                report.missingKeywords.map((keyword, index) => (
                  <span
                    key={`${keyword}-${index}`}
                    className="rounded-full border border-[#B9D0E8] bg-[#EAF3FF] px-3 py-1.5 text-xs font-medium text-[#35699F]"
                  >
                    {keyword}
                  </span>
                ))
              ) : (
                <p className="text-sm text-[#617187]">
                  No critical keywords identified.
                </p>
              )}
            </div>
          </ContentCard>
        </div>
      </div>

      <div className="mt-4 flex flex-col justify-between gap-4 rounded-2xl border border-[#B9D0E8] bg-[#EAF3FF] p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-[#26364B]">
            Your analysis is complete
          </p>

          <p className="mt-1 text-xs leading-5 text-[#617187]">
            Continue to select the role you want to target.
          </p>

          {status && (
            <p className="mt-2 text-xs text-[#35699F]">
              {status}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#477DB8] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#35699F]"
        >
          Continue to jobs
          <ArrowRightIcon />
        </button>
      </div>
    </div>
  );
}

function JobsWorkspace({
  jobs,
  loading,
  onContinue,
  onPrepareJob,
}: {
  jobs: JobMatch[];
  loading: boolean;
  onContinue: () => void;
  onPrepareJob: (
    job: JobMatch & {
      url?: string;
      source?: string;
      postedAt?: string;
      employmentType?: string;
      isLive?: boolean;
      description?: string;
    },
    brief: string
  ) => void;
}) {
  return (
    <div className="mx-auto max-w-[1320px]">
      {loading ? (
        <JobLoadingState />
      ) : jobs.length > 0 ? (
        <JobMatches jobs={jobs} onPrepareJob={onPrepareJob} onContinue={onContinue} />
      ) : (
        <EmptyState
          icon={<BriefcaseIcon />}
          title="No job matches available"
          description="Continue to tailoring and paste a job description manually."
          action={
            <button
              type="button"
              onClick={onContinue}
              className="rounded-xl bg-[#477DB8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#35699F]"
            >
              Open tailoring workspace
            </button>
          }
        />
      )}
    </div>
  );
}

function WorkspacePageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col justify-between gap-5 rounded-2xl border border-[#D7E3F0] bg-white p-5 sm:flex-row sm:items-center sm:p-6">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#477DB8]">
          {eyebrow}
        </p>

        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-[#26364B] sm:text-3xl">
          {title}
        </h1>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#617187]">
          {description}
        </p>
      </div>

      {action}
    </header>
  );
}

function ContentCard({
  eyebrow,
  title,
  icon,
  action,
  children,
}: {
  eyebrow: string;
  title: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#D7E3F0] bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-5">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#617187]">
            {eyebrow}
          </p>

          <h2 className="mt-2 text-lg font-semibold text-[#26364B]">
            {title}
          </h2>
        </div>

        {action || icon}
      </div>

      <div className="mt-5">{children}</div>
    </section>
  );
}

function PrimaryScoreCard({
  label,
  value,
  description,
}: {
  label: string;
  value: number;
  description: string;
}) {
  const score = Math.max(0, Math.min(100, Math.round(value)));

  const labelText =
    score >= 85
      ? "Excellent"
      : score >= 70
      ? "Strong"
      : score >= 55
      ? "Developing"
      : "Needs work";

  return (
    <article className="rounded-2xl border border-[#D7E3F0] bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-[#617187]">
          {label}
        </p>

        <ScoreRing score={score} />
      </div>

      <p className="mt-5 text-2xl font-semibold text-[#26364B]">
        {labelText}
      </p>

      <p className="mt-2 text-xs leading-5 text-[#617187]">
        {description}
      </p>
    </article>
  );
}

function ProbabilityCard({ value }: { value: string }) {
  return (
    <article className="rounded-2xl border border-[#D7E3F0] bg-white p-5">
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium text-[#617187]">
          Hiring probability
        </p>

        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D7E3F0] bg-[#F5F8FC] text-[#617187]">
          <TrendIcon />
        </span>
      </div>

      <p className="mt-7 text-2xl font-semibold text-[#26364B]">
        {value}
      </p>

      <p className="mt-2 text-xs leading-5 text-[#617187]">
        Estimated likelihood based on the current resume.
      </p>
    </article>
  );
}

function ScoreRing({ score }: { score: number }) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative h-14 w-14">
      <svg
        viewBox="0 0 52 52"
        className="h-full w-full -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="26"
          cy="26"
          r={radius}
          fill="none"
          stroke="#252525"
          strokeWidth="4"
        />

        <circle
          cx="26"
          cy="26"
          r={radius}
          fill="none"
          stroke="#f97316"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>

      <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold text-[#26364B]">
        {score}
      </span>
    </div>
  );
}

function CompactListCard({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: "positive" | "warning";
}) {
  return (
    <section className="rounded-2xl border border-[#D7E3F0] bg-white p-5">
      <div className="flex items-center gap-2">
        <span
          className={`h-2 w-2 rounded-full ${
            tone === "positive"
              ? "bg-emerald-400"
              : "bg-[#477DB8]"
          }`}
        />

        <h3 className="text-sm font-medium text-[#26364B]">
          {title}
        </h3>
      </div>

      <ul className="mt-5 space-y-4">
        {items.length > 0 ? (
          items.slice(0, 5).map((item, index) => (
            <li
              key={`${item}-${index}`}
              className="flex gap-3 text-xs leading-6 text-[#617187]"
            >
              <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-[#8492A5]" />
              {item}
            </li>
          ))
        ) : (
          <li className="text-xs text-[#617187]">
            No data available.
          </li>
        )}
      </ul>
    </section>
  );
}

function AnalysisProgress({
  stage,
}: {
  stage: AnalysisStage;
}) {
  const stages: {
    id: AnalysisStage;
    label: string;
  }[] = [
    { id: "uploading", label: "Uploading document" },
    { id: "extracting", label: "Reading experience and skills" },
    { id: "evaluating", label: "Evaluating resume quality" },
    { id: "matching", label: "Finding relevant roles" },
  ];

  const currentIndex = stages.findIndex(
    (item) => item.id === stage
  );

  const progress =
    currentIndex >= 0
      ? ((currentIndex + 1) / stages.length) * 100
      : 8;

  return (
    <div className="mt-5 rounded-[1.5rem] border border-[#B9D0E8] bg-[#EAF3FF] p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#35699F]">
            OffernHire is working
          </p>

          <p className="mt-1 text-[11px] text-[#617187]">
            This usually takes less than a minute.
          </p>
        </div>

        <span className="text-xs font-semibold text-[#35699F]">
          {Math.round(progress)}%
        </span>
      </div>

      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#D7E3F0]">
        <div
          className="h-full rounded-full bg-[#477DB8] transition-all duration-700"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-5 space-y-3">
        {stages.map((item, index) => {
          const complete = index < currentIndex;
          const active = index === currentIndex;

          return (
            <div
              key={item.id}
              className="flex items-center gap-3"
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                  complete
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                    : active
                    ? "border-[#B9D0E8] bg-[#EAF3FF] text-[#35699F]"
                    : "border-[#D7E3F0] text-[#8492A5]"
                }`}
              >
                {complete ? (
                  <CheckSmallIcon />
                ) : active ? (
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#477DB8]" />
                ) : (
                  <span className="h-1 w-1 rounded-full bg-[#D7E3F0]" />
                )}
              </span>

              <span
                className={`text-xs ${
                  complete || active
                    ? "text-[#617187]"
                    : "text-[#617187]"
                }`}
              >
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function JobLoadingState() {
  return (
    <div className="mt-6 grid gap-4">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-[1.5rem] border border-[#D7E3F0] bg-white p-6"
        >
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-[#EAF3FF]" />

            <div className="flex-1">
              <div className="h-3 w-28 rounded bg-[#EAF3FF]" />
              <div className="mt-3 h-5 w-64 max-w-full rounded bg-[#EAF3FF]" />
            </div>

            <div className="h-14 w-14 rounded-full bg-[#EAF3FF]" />
          </div>

          <div className="mt-6 grid gap-3 md:grid-cols-2">
            <div className="h-28 rounded-xl bg-[#EAF3FF]" />
            <div className="h-28 rounded-xl bg-[#EAF3FF]" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mt-6 flex min-h-[440px] flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-[#D7E3F0] bg-white p-10 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D7E3F0] bg-[#F5F8FC] text-[#617187]">
        {icon}
      </div>

      <h2 className="mt-5 text-lg font-medium text-[#26364B]">
        {title}
      </h2>

      <p className="mt-2 max-w-md text-sm leading-6 text-[#617187]">
        {description}
      </p>

      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

function ProcessItem({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-[#D7E3F0] bg-[#F5F8FC] p-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#B9D0E8] bg-[#EAF3FF] text-[10px] font-semibold text-[#35699F]">
        {number}
      </span>

      <div>
        <p className="text-sm font-medium text-[#26364B]">
          {title}
        </p>

        <p className="mt-1 text-[11px] text-[#617187]">
          {description}
        </p>
      </div>
    </div>
  );
}

function TrustMetric({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-[#D7E3F0] bg-[#F5F8FC] px-3 py-3">
      <CheckSmallIcon />
      <span className="text-[11px] text-[#617187]">
        {label}
      </span>
    </div>
  );
}

function SidebarMetric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-[#D7E3F0] bg-[#F5F8FC] p-3">
      <p className="text-[10px] text-[#617187]">{label}</p>
      <p className="mt-1 text-lg font-semibold text-[#26364B]">
        {value}
      </p>
    </div>
  );
}

function StatusBadge({ label }: { label: string }) {
  return (
    <span className="hidden items-center gap-2 rounded-full border border-emerald-500/15 bg-emerald-500/[0.06] px-3 py-1.5 text-[10px] font-medium text-emerald-400 sm:inline-flex">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
      {label}
    </span>
  );
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;

  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getInitials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

function UploadIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-6 w-6"
      aria-hidden="true"
    >
      <path
        d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"
        stroke="currentColor"
        strokeWidth="1.7"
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
        d="M4 19V9m5 10V5m5 14v-7m5 7V3"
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
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DocumentSmallIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path
        d="M7 3h7l4 4v14H7V3Zm7 0v5h5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4"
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

function RefreshIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path
        d="M20 6v5h-5M4 18v-5h5M18.5 9A7 7 0 0 0 6 7.5L4 11m16 2-2 3.5A7 7 0 0 1 5.5 15"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path
        d="M12 3 5 6v5c0 4.6 2.8 8 7 10 4.2-2 7-5.4 7-10V6l-7-3Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />

      <path
        d="m9 12 2 2 4-4"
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

function VerdictIcon() {
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D7E3F0] bg-[#F5F8FC] text-[#477DB8]">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-4 w-4"
        aria-hidden="true"
      >
        <path
          d="M5 5h14v14H5V5Zm4 4h6m-6 4h6m-6 4h3"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

function TrendIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path
        d="m5 16 5-5 3 3 6-7m-4 0h4v4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckSmallIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-3 w-3 text-emerald-400"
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

function LoadingSpinner() {
  return (
    <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
  );
}