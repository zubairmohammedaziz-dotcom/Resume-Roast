"use client";

import BrandHeader from "@/components/BrandHeader";
import Image from "next/image";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bookmark,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Crown,
  FileSearch,
  FileText,
  Gauge,
  Home,
  Lightbulb,
  LogOut,
  MapPin,
  Rocket,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  UserRound,
} from "lucide-react";

const PLAN_UPDATED_EVENT = "offernhire-plan-updated";

type SavedReport = {
  id: string;
  resumeName: string;
  createdAt: string;
  report: {
    atsScore?: number;
    recruiterScore?: number;
    hiringProbability?: string;
  };
};

type SavedJob = {
  company: string;
  role: string;
  location: string;
  salary: string;
  url: string;
  match: number;
};

type Application = {
  id: string;
  job_data: {
    company: string;
    role: string;
    location?: string;
    url?: string;
  };
  status: "started" | "applied" | "assessment" | "interview" | "offered" | "rejected" | "withdrawn";
  applied_at: string;
  updated_at?: string;
  interview_at: string | null;
  notes: string;
};

type ActivityItem = {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  atsScore?: number;
};

export default function Dashboard() {
  const { data: session, status } = useSession();

  const [reports, setReports] = useState<SavedReport[]>([]);
  const [savedJobs, setSavedJobs] = useState<SavedJob[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [applicationCompany, setApplicationCompany] = useState("");
  const [applicationRole, setApplicationRole] = useState("");
  const [applicationLoading, setApplicationLoading] = useState(false);
  const [trackingJobUrl, setTrackingJobUrl] = useState<string | null>(null);

  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [planLoaded, setPlanLoaded] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (status === "loading") return;

    let cancelled = false;

    async function loadDashboardData() {
      const localReports = safeParseArray<SavedReport>(
        localStorage.getItem("resumeReports")
      );
      const localJobs = safeParseArray<SavedJob>(
        localStorage.getItem("savedJobs")
      );

      setReports(localReports);
      setSavedJobs(localJobs);

      if (status !== "authenticated") {
        setHistoryLoaded(true);
        return;
      }

      try {
        const loadCloudData = async () => {
          const response = await fetch("/api/dashboard/data", {
            cache: "no-store",
          });
          if (!response.ok) throw new Error("Dashboard data request failed.");
          return response.json();
        };

        let cloudData = await loadCloudData();
        const cloudReports: SavedReport[] = cloudData.reports || [];
        const cloudJobs: SavedJob[] = cloudData.savedJobs || [];

        const cloudReportIds = new Set(cloudReports.map((item) => item.id));
        const jobKey = (job: SavedJob) =>
          job.url || `${job.company || "company"}-${job.role || "role"}-${job.location || "location"}`;
        const cloudJobKeys = new Set(cloudJobs.map(jobKey));

        const reportsToMigrate = localReports.filter(
          (item) => !cloudReportIds.has(item.id)
        );
        const jobsToMigrate = localJobs.filter(
          (item) => !cloudJobKeys.has(jobKey(item))
        );

        await Promise.all([
          ...reportsToMigrate.map((item) =>
            fetch("/api/dashboard/data", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                type: "report",
                id: item.id,
                resumeName: item.resumeName,
                report: item.report,
                createdAt: item.createdAt,
              }),
            })
          ),
          ...jobsToMigrate.map((job) =>
            fetch("/api/dashboard/data", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ type: "job", job }),
            })
          ),
        ]);

        if (reportsToMigrate.length || jobsToMigrate.length) {
          cloudData = await loadCloudData();
        }

        if (!cancelled) {
          setReports(cloudData.reports || []);
          setSavedJobs(cloudData.savedJobs || []);
        }
      } catch (error) {
        console.error("Unable to sync dashboard history:", error);
        if (!cancelled) {
          setReports(localReports);
          setSavedJobs(localJobs);
        }
      } finally {
        if (!cancelled) setHistoryLoaded(true);
      }
    }

    void loadDashboardData();

    return () => {
      cancelled = true;
    };
  }, [status]);

  useEffect(() => {
    let cancelled = false;

    if (status !== "authenticated") {
      void Promise.resolve().then(() => {
        if (!cancelled) setApplications([]);
      });

      return () => {
        cancelled = true;
      };
    }

    async function loadApplications() {
      try {
        const response = await fetch("/api/dashboard/applications", {
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Unable to load applications.");
        const data = await response.json();
        if (!cancelled) setApplications(data.applications || []);
      } catch (error) {
        console.error("Application tracker load failed:", error);
      }
    }

    void loadApplications();
    return () => {
      cancelled = true;
    };
  }, [status]);

  useEffect(() => {
    if (status === "loading") return;

    let cancelled = false;

    async function syncPlan() {
      try {
        const response = await fetch("/api/subscription/status", {
          credentials: "include",
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Unable to verify subscription status.");
        }

        const data = await response.json();

        if (!cancelled) {
          setIsPro(data.isPro === true);
        }
      } catch (error) {
        console.error("Dashboard subscription check failed:", error);

        if (!cancelled) {
          setIsPro(false);
        }
      } finally {
        if (!cancelled) {
          setPlanLoaded(true);
        }
      }
    }

    function handlePlanUpdate() {
      void syncPlan();
    }

    void syncPlan();

    window.addEventListener(PLAN_UPDATED_EVENT, handlePlanUpdate);
    window.addEventListener("storage", handlePlanUpdate);
    window.addEventListener("focus", handlePlanUpdate);

    return () => {
      cancelled = true;
      window.removeEventListener(PLAN_UPDATED_EVENT, handlePlanUpdate);
      window.removeEventListener("storage", handlePlanUpdate);
      window.removeEventListener("focus", handlePlanUpdate);
    };
  }, [status]);

  useEffect(() => {
    if (!message) {
      return;
    }

    const timeout = window.setTimeout(() => {
      setMessage("");
    }, 3500);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [message]);

  const dashboardStats = useMemo(() => {
    const reportsByDate = [...reports].sort(
      (a, b) =>
        getDateValue(a.createdAt) - getDateValue(b.createdAt)
    );

    const scoredReports = reportsByDate.filter(
      (item) =>
        typeof item.report?.atsScore === "number" &&
        Number.isFinite(item.report.atsScore)
    );

    const scores = scoredReports.map(
      (item) => item.report.atsScore as number
    );

    const averageAts =
      scores.length > 0
        ? Math.round(
            scores.reduce((total, score) => total + score, 0) /
              scores.length
          )
        : 0;

    const firstAts = scores.length > 0 ? scores[0] : 0;
    const latestAts =
      scores.length > 0 ? scores[scores.length - 1] : 0;
    const bestAts =
      scores.length > 0 ? Math.max(...scores) : 0;

    const atsChange =
      scores.length >= 2 ? Math.round(latestAts - firstAts) : 0;

    const strongestJobMatch =
      savedJobs.length > 0
        ? Math.max(
            ...savedJobs.map((job) =>
              typeof job.match === "number" &&
              Number.isFinite(job.match)
                ? job.match
                : 0
            )
          )
        : 0;

    return {
      reportCount: reports.length,
      jobCount: savedJobs.length,
      averageAts,
      firstAts,
      latestAts,
      bestAts,
      atsChange,
      strongestJobMatch,
    };
  }, [reports, savedJobs]);

  const recentActivity = useMemo<ActivityItem[]>(() => {
    return [...reports]
      .sort(
        (a, b) =>
          getDateValue(b.createdAt) - getDateValue(a.createdAt)
      )
      .slice(0, 4)
      .map((item) => ({
        id: item.id,
        title: item.resumeName || "Resume analysis",
        description:
          typeof item.report?.atsScore === "number"
            ? `ATS score: ${Math.round(item.report.atsScore)}`
            : "Resume analysis completed",
        createdAt: item.createdAt,
        atsScore: item.report?.atsScore,
      }));
  }, [reports]);

  const recommendedAction = useMemo(() => {
    if (reports.length === 0) {
      return {
        title: "Analyze your first resume",
        description:
          "Start with an ATS and recruiter review to identify your most important improvements.",
        label: "Analyze resume",
        href: "/#resume-analyzer",
        icon: <FileSearch className="h-5 w-5" />,
      };
    }

    if (
      dashboardStats.latestAts > 0 &&
      dashboardStats.latestAts < 70
    ) {
      return {
        title: "Strengthen your latest resume",
        description:
          "Your latest ATS score is below 70. Improve keywords, structure and role alignment before applying.",
        label: "Improve resume",
        href: "/#resume-analyzer",
        icon: <Target className="h-5 w-5" />,
      };
    }

    if (savedJobs.length === 0) {
      if (!isPro) {
        return {
          title: "Browse your resume",
          description:
            "Choose a resume or upload one to continue with job matching.",
          label: "Browse resume",
          href: "/#resume-analyzer",
          icon: <FileSearch className="h-5 w-5" />,
        };
      }

      return {
        title: "Find matching opportunities",
        description:
          "Your saved resume is ready. Generate relevant job matches and save the strongest roles.",
        label: "Find jobs",
        href: "/?action=find-jobs",
        icon: <BriefcaseBusiness className="h-5 w-5" />,
      };
    }

    return {
      title: "Tailor your resume for a saved role",
      description:
        "Use one of your saved opportunities to create a more targeted application.",
      label: "Review saved jobs",
      href: "#saved-opportunities",
      icon: <Rocket className="h-5 w-5" />,
    };
  }, [
    reports.length,
    savedJobs.length,
    dashboardStats.latestAts,
    isPro,
  ]);

  const firstName =
    session?.user?.name
      ?.trim()
      .split(/\s+/)
      .filter(Boolean)[0] || "there";

  function deleteReport(item: SavedReport) {
    const confirmed = window.confirm(
      `Delete "${
        item.resumeName || "this resume report"
      }"? This cannot be undone.`
    );

    if (!confirmed) {
      return;
    }

    const updatedReports = reports.filter(
      (report) => report.id !== item.id
    );

    localStorage.setItem(
      "resumeReports",
      JSON.stringify(updatedReports)
    );

    setReports(updatedReports);
    void fetch("/api/dashboard/data", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "report", id: item.id }),
    }).catch((error) => console.error("Report delete sync failed:", error));
    setMessage("Resume report deleted.");
  }

  function deleteSavedJob(jobToDelete: SavedJob) {
    const confirmed = window.confirm(
      `Remove "${jobToDelete.role}" at ${jobToDelete.company} from your saved opportunities?`
    );

    if (!confirmed) {
      return;
    }

    const updatedJobs = savedJobs.filter(
      (job) =>
        !(
          job.company === jobToDelete.company &&
          job.role === jobToDelete.role &&
          job.url === jobToDelete.url
        )
    );

    localStorage.setItem(
      "savedJobs",
      JSON.stringify(updatedJobs)
    );

    setSavedJobs(updatedJobs);
    void fetch("/api/dashboard/data", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "job", job: jobToDelete }),
    }).catch((error) => console.error("Saved job delete sync failed:", error));
    setMessage("Saved opportunity removed.");
  }

  async function addSavedJobToTracker(job: SavedJob) {
    const jobUrl = job.url.trim().toLowerCase();
    const jobCompany = job.company.trim().toLowerCase();
    const jobRole = job.role.trim().toLowerCase();

    const alreadyTracked = applications.some((application) => {
      const tracked = application.job_data;
      const trackedUrl =
        typeof tracked?.url === "string" ? tracked.url.trim().toLowerCase() : "";
      const trackedCompany =
        typeof tracked?.company === "string"
          ? tracked.company.trim().toLowerCase()
          : "";
      const trackedRole =
        typeof tracked?.role === "string" ? tracked.role.trim().toLowerCase() : "";

      return (
        (jobUrl !== "" && trackedUrl === jobUrl) ||
        (trackedCompany === jobCompany && trackedRole === jobRole)
      );
    });

    if (alreadyTracked) {
      setMessage("This opportunity is already in your application tracker.");
      return;
    }

    setTrackingJobUrl(job.url);
    try {
      const response = await fetch("/api/dashboard/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          job: {
            company: job.company,
            role: job.role,
            location: job.location,
            url: job.url,
            salary: job.salary,
            match: job.match,
          },
          status: "applied",
          appliedAt: new Date().toISOString(),
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to track application.");

      setApplications((current) => [data.application, ...current]);
      setMessage("Opportunity added to your application tracker.");
    } catch (error) {
      console.error("Saved job tracking failed:", error);
      setMessage("Unable to track this opportunity. Please try again.");
    } finally {
      setTrackingJobUrl(null);
    }
  }

  async function addApplication(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!applicationCompany.trim() || !applicationRole.trim()) return;

    setApplicationLoading(true);
    try {
      const response = await fetch("/api/dashboard/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          job: {
            company: applicationCompany.trim(),
            role: applicationRole.trim(),
          },
          status: "applied",
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to add application.");

      setApplications((current) => [data.application, ...current]);
      setApplicationCompany("");
      setApplicationRole("");
      setMessage("Application added to your tracker.");
    } catch (error) {
      console.error("Application creation failed:", error);
      setMessage("Unable to add application. Please try again.");
    } finally {
      setApplicationLoading(false);
    }
  }

  async function updateApplication(id: string, updates: Record<string, string>) {
    try {
      const response = await fetch("/api/dashboard/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...updates }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update application.");

      setApplications((current) =>
        current.map((item) => item.id === id ? data.application : item)
      );
      setMessage("Application progress updated.");
    } catch (error) {
      console.error("Application update failed:", error);
      setMessage("Unable to update application.");
    }
  }

  async function deleteApplication(id: string) {
    if (!window.confirm("Delete this application from your tracker?")) return;

    try {
      const response = await fetch("/api/dashboard/applications", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!response.ok) throw new Error("Unable to delete application.");

      setApplications((current) => current.filter((item) => item.id !== id));
      setMessage("Application removed.");
    } catch (error) {
      console.error("Application deletion failed:", error);
      setMessage("Unable to delete application.");
    }
  }

  function openReport(item: SavedReport) {
    localStorage.setItem(
      "selectedResumeReport",
      JSON.stringify(item)
    );

    window.location.assign("/report");
  }

  return (
    <main className="min-h-screen bg-black text-white">
      <BrandHeader />
      <DashboardHeader
        userName={session?.user?.name}
        userEmail={session?.user?.email}
        loadingSession={status === "loading"}
        isPro={isPro}
        planLoaded={planLoaded}
      />

      <div className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8 lg:py-12">
        <section className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#0b0b0b] px-4 py-6 shadow-[0_30px_100px_rgba(0,0,0,0.4)] sm:rounded-[2rem] sm:px-8 sm:py-8 lg:px-10 lg:py-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[-100px] top-[-140px] h-[360px] w-[360px] rounded-full bg-orange-500/[0.1] blur-[120px]"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[-160px] left-[-120px] h-[320px] w-[320px] rounded-full bg-amber-500/[0.05] blur-[120px]"
          />

          <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/20 bg-orange-500/[0.07] px-3 py-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-orange-400" />

                  <span className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-300">
                    OffernHire Career Dashboard
                  </span>
                </div>

                {planLoaded && <PlanBadge isPro={isPro} />}
              </div>

              <h1 className="mt-5 max-w-3xl text-2xl font-semibold tracking-[-0.04em] text-white sm:text-4xl lg:text-5xl">
                Welcome back, {firstName}.
              </h1>

              <p className="mt-4 max-w-2xl text-sm leading-7 text-zinc-300 sm:text-base">
                Track your resume progress, revisit saved
                opportunities and take the next best step in your
                job search.
              </p>
            </div>

            <Link
              href="/#resume-analyzer"
              className="group inline-flex min-h-12 w-full items-center justify-center gap-2 self-stretch rounded-xl bg-orange-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-orange-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 focus-visible:ring-offset-black sm:w-auto sm:self-start lg:self-auto"
            >
              Analyze another resume
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </section>

        <section className="mt-6 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
          <RecommendedAction
            title={recommendedAction.title}
            description={recommendedAction.description}
            label={recommendedAction.label}
            href={recommendedAction.href}
            icon={recommendedAction.icon}
          />

          <SubscriptionCard
            isPro={isPro}
            planLoaded={planLoaded}
          />
        </section>

        <section
          aria-label="Dashboard overview"
          className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
        >
          <DashboardMetric
            label="Latest ATS"
            value={
              dashboardStats.latestAts > 0
                ? `${dashboardStats.latestAts}%`
                : "—"
            }
            description="Most recent scored report"
            icon={<Gauge className="h-4 w-4" />}
          />

          <DashboardMetric
            label="Best ATS"
            value={
              dashboardStats.bestAts > 0
                ? `${dashboardStats.bestAts}%`
                : "—"
            }
            description="Highest saved ATS score"
            icon={<Target className="h-4 w-4" />}
          />

          <DashboardMetric
            label="ATS progress"
            value={
              dashboardStats.reportCount >= 2
                ? formatChange(dashboardStats.atsChange)
                : "—"
            }
            description="First to latest scored report"
            icon={
              dashboardStats.atsChange >= 0 ? (
                <TrendingUp className="h-4 w-4" />
              ) : (
                <TrendingDown className="h-4 w-4" />
              )
            }
          />

          <DashboardMetric
            label="Best job match"
            value={
              dashboardStats.strongestJobMatch > 0
                ? `${Math.round(
                    dashboardStats.strongestJobMatch
                  )}%`
                : "—"
            }
            description="Highest saved opportunity match"
            icon={<BriefcaseBusiness className="h-4 w-4" />}
          />
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-3">
          <QuickAction
            href="/#resume-analyzer"
            title="Analyze a resume"
            description="Get updated ATS and recruiter feedback."
            icon={<FileSearch className="h-5 w-5" />}
          />

          <QuickAction
            href="#saved-reports"
            title="Review reports"
            description={`${dashboardStats.reportCount} saved ${
              dashboardStats.reportCount === 1
                ? "analysis"
                : "analyses"
            } available.`}
            icon={<FileText className="h-5 w-5" />}
          />

          <QuickAction
            href="#saved-opportunities"
            title="Saved opportunities"
            description={`${dashboardStats.jobCount} saved ${
              dashboardStats.jobCount === 1 ? "role" : "roles"
            } to revisit.`}
            icon={<Bookmark className="h-5 w-5" />}
          />
        </section>

        {message && (
          <div
            role="status"
            aria-live="polite"
            className="mt-6 rounded-xl border border-emerald-500/15 bg-emerald-500/[0.05] px-4 py-3 text-sm text-emerald-300"
          >
            {message}
          </div>
        )}

        <section className="mt-12 grid gap-6 xl:grid-cols-[1.6fr_0.8fr]">
          <div
            id="saved-reports"
            className="scroll-mt-24"
            aria-labelledby="reports-title"
          >
            <SectionHeading
              id="reports-title"
              eyebrow="Resume history"
              title="Saved career reports"
              description="Review your scores, recruiter feedback and recommendations."
              count={reports.length}
            />

            {!historyLoaded ? (
              <LoadingCards />
            ) : reports.length === 0 ? (
              <EmptyState
                icon={<FileSearch className="h-6 w-6" />}
                title="No resume reports yet"
                description="Your completed analyses will appear here so you can revisit and compare them."
                actionLabel="Analyze your first resume"
                actionHref="/#resume-analyzer"
              />
            ) : (
              <div className="mt-5 grid gap-4">
                {[...reports]
                  .sort(
                    (a, b) =>
                      getDateValue(b.createdAt) -
                      getDateValue(a.createdAt)
                  )
                  .map((item) => (
                    <ReportCard
                      key={item.id}
                      item={item}
                      onOpen={openReport}
                      onDelete={deleteReport}
                    />
                  ))}
              </div>
            )}
          </div>

          <aside aria-labelledby="activity-title">
            <SectionHeading
              id="activity-title"
              eyebrow="Progress"
              title="Recent activity"
              description="Your latest completed resume analyses."
              count={recentActivity.length}
            />

            <div className="mt-5 rounded-[1.4rem] border border-white/[0.08] bg-[#0b0b0b] p-5 sm:p-6">
              {!historyLoaded ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((item) => (
                    <div
                      key={item}
                      className="h-16 animate-pulse rounded-xl bg-white/[0.025]"
                    />
                  ))}
                </div>
              ) : recentActivity.length === 0 ? (
                <div className="py-8 text-center">
                  <Lightbulb className="mx-auto h-6 w-6 text-orange-400" />

                  <p className="mt-3 text-sm font-semibold text-white">
                    Your progress starts here
                  </p>

                  <p className="mt-2 text-xs leading-5 text-zinc-400">
                    Complete an analysis to begin building your
                    activity timeline.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {recentActivity.map((activity) => (
                    <button
                      key={activity.id}
                      type="button"
                      onClick={() => {
                        const report = reports.find(
                          (item) => item.id === activity.id
                        );

                        if (report) {
                          openReport(report);
                        }
                      }}
                      className="group flex w-full items-start gap-3 rounded-xl px-2 py-3 text-left transition hover:bg-white/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/15 bg-emerald-500/[0.05] text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-zinc-300">
                          {activity.title}
                        </span>

                        <span className="mt-1 block text-xs text-zinc-400">
                          {activity.description}
                        </span>

                        <span className="mt-1 block text-xs text-zinc-400">
                          {formatDate(activity.createdAt)}
                        </span>
                      </span>

                      <ChevronRight className="mt-2 h-4 w-4 shrink-0 text-zinc-800 transition group-hover:translate-x-0.5 group-hover:text-orange-400" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <CareerProgress
              averageAts={dashboardStats.averageAts}
              reportCount={dashboardStats.reportCount}
              jobCount={dashboardStats.jobCount}
            />
          </aside>
        </section>

        <section id="application-tracker" className="mt-12 scroll-mt-24">
          <SectionHeading
            id="application-tracker-title"
            eyebrow="Career pipeline"
            title="Application tracker"
            description="Track the roles you've applied for and manage every next step."
            count={applications.length}
          />

          <form onSubmit={addApplication} className="mt-5 grid gap-3 rounded-2xl border border-white/[0.08] bg-[#0b0b0b] p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <label className="block text-xs text-zinc-400">
              Company
              <input
                value={applicationCompany}
                onChange={(event) => setApplicationCompany(event.target.value)}
                placeholder="e.g. Google"
                required
                className="mt-2 min-h-11 w-full rounded-xl border border-white/10 bg-black px-3 text-sm text-white outline-none focus:border-orange-500"
              />
            </label>
            <label className="block text-xs text-zinc-400">
              Job title
              <input
                value={applicationRole}
                onChange={(event) => setApplicationRole(event.target.value)}
                placeholder="e.g. Marketing Manager"
                required
                className="mt-2 min-h-11 w-full rounded-xl border border-white/10 bg-black px-3 text-sm text-white outline-none focus:border-orange-500"
              />
            </label>
            <button
              type="submit"
              disabled={applicationLoading}
              className="min-h-11 rounded-xl bg-orange-500 px-5 text-sm font-bold text-black transition hover:bg-orange-400 disabled:opacity-50"
            >
              {applicationLoading ? "Adding..." : "Add application"}
            </button>
          </form>

          {applications.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-white/[0.08] bg-[#0b0b0b] p-6 text-center">
              <BriefcaseBusiness className="mx-auto h-6 w-6 text-orange-400" />
              <p className="mt-3 text-sm font-semibold text-white">No applications tracked yet</p>
              <p className="mt-1 text-xs text-zinc-300">Add a role above after you apply. Your progress will be saved to your account.</p>
            </div>
          ) : (
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              {applications.map((application) => (
                <article key={application.id} className="rounded-2xl border border-white/[0.08] bg-[#0b0b0b] p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-white">{application.job_data.role}</h3>
                      <p className="mt-1 text-sm text-zinc-400">{application.job_data.company}</p>
                      <p className="mt-1 text-xs text-zinc-400">
                        Applied {formatDate(application.applied_at)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteApplication(application.id)}
                      className="rounded-lg p-2 text-zinc-400 transition hover:bg-red-500/10 hover:text-red-400"
                      aria-label="Delete application"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <label className="mt-4 block text-xs text-zinc-300">
                    Application status
                    <select
                      value={application.status}
                      onChange={(event) => void updateApplication(application.id, { status: event.target.value })}
                      className="mt-2 min-h-10 w-full rounded-xl border border-white/10 bg-black px-3 text-sm text-white outline-none focus:border-orange-500"
                    >
                      <option value="started">Application started</option>
                      <option value="applied">Applied</option>
                      <option value="assessment">Assessment</option>
                      <option value="interview">Interview</option>
                      <option value="offered">Offered</option>
                      <option value="rejected">Rejected</option>
                      <option value="withdrawn">Withdrawn</option>
                    </select>
                  </label>

                  <label className="mt-3 block text-xs text-zinc-300">
                    Interview date
                    <input
                      type="date"
                      value={application.interview_at ? application.interview_at.slice(0, 10) : ""}
                      onClick={(event) => event.currentTarget.showPicker()}
                      onChange={(event) => void updateApplication(application.id, { interviewAt: event.target.value })}
                      className="mt-2 min-h-10 w-full rounded-xl border border-white/10 bg-black px-3 text-sm text-white outline-none focus:border-orange-500"
                    />
                  </label>

                  <label className="mt-3 block text-xs text-zinc-300">
                    Notes
                    <textarea
                      key={`${application.id}-${application.updated_at || application.notes}`}
                      defaultValue={application.notes || ""}
                      onBlur={(event) => {
                        if (event.target.value !== (application.notes || "")) {
                          void updateApplication(application.id, { notes: event.target.value });
                        }
                      }}
                      rows={2}
                      placeholder="Recruiter contact, interview feedback, next steps..."
                      className="mt-2 w-full rounded-xl border border-white/10 bg-black px-3 py-2 text-sm text-white outline-none focus:border-orange-500"
                    />
                  </label>
                </article>
              ))}
            </div>
          )}
        </section>

        <section
          id="saved-opportunities"
          className="mt-12 scroll-mt-24"
          aria-labelledby="saved-jobs-title"
        >
          <SectionHeading
            id="saved-jobs-title"
            eyebrow="Opportunity tracker"
            title="Saved career opportunities"
            description="Return to roles saved from your Career Opportunity Hub."
            count={savedJobs.length}
          />

          {!historyLoaded ? (
            <LoadingCards />
          ) : savedJobs.length === 0 ? (
            <EmptyState
              icon={<BriefcaseBusiness className="h-6 w-6" />}
              title="No saved opportunities"
              description="Save promising roles from your job recommendations and they will appear here."
              actionLabel="Find matching jobs"
              actionHref="/#resume-analyzer"
            />
          ) : (
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {savedJobs.map((job, index) => (
                <JobCard
                  key={`${job.company}-${job.role}-${job.url}-${index}`}
                  job={job}
                  onDelete={deleteSavedJob}
                  onApply={addSavedJobToTracker}
                  tracking={trackingJobUrl === job.url}
                />
              ))}
            </div>
          )}
        </section>

        <div className="mt-12 flex justify-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-300 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to OffernHire
          </Link>
        </div>
      </div>
    </main>
  );
}

function DashboardHeader({
  userName,
  userEmail,
  loadingSession,
  isPro,
  planLoaded,
}: {
  userName?: string | null;
  userEmail?: string | null;
  loadingSession: boolean;
  isPro: boolean;
  planLoaded: boolean;
}) {
  return (
    <header className="offernhire-brand-header sticky top-0 z-50 border-b border-[#28466d] bg-[#142B4E]">
      <div className="mx-auto flex min-h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500 font-black text-black">
            O
          </span>

          <span className="hidden sm:block">
            <span className="block text-sm font-semibold text-white">
              OffernHire
            </span>

            <span className="block text-xs text-zinc-400">
              Your AI Career Copilot
            </span>
          </span>
        </Link>

        <nav
          className="flex items-center gap-2"
          aria-label="Dashboard navigation"
        >
          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.025] px-3 text-sm font-medium text-zinc-400 transition hover:border-white/20 hover:text-white sm:px-4"
          >
            <Home className="h-4 w-4" />
            <span className="hidden sm:inline">Home</span>
          </Link>

          {!loadingSession && (
            <div className="hidden items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-2 md:flex">
              <UserRound className="h-4 w-4 text-zinc-400" />

              <div className="max-w-[180px]">
                <div className="flex items-center gap-2">
                  <p className="truncate text-xs font-medium text-zinc-300">
                    {userName || "OffernHire User"}
                  </p>

                  {planLoaded && isPro && (
                    <Crown className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                  )}
                </div>

                {userEmail && (
                  <p className="truncate text-xs text-zinc-400">
                    {userEmail}
                  </p>
                )}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/" })}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.025] px-3 text-sm font-medium text-zinc-400 transition hover:border-red-500/25 hover:bg-red-500/[0.04] hover:text-red-300 sm:px-4"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </nav>
      </div>
    </header>
  );
}

function RecommendedAction({
  title,
  description,
  label,
  href,
  icon,
}: {
  title: string;
  description: string;
  label: string;
  href: string;
  icon: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-orange-500/15 bg-orange-500/[0.035] p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-orange-500/20 bg-orange-500/[0.08] text-orange-400">
            {icon}
          </span>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.17em] text-orange-400">
              Recommended next step
            </p>

            <h2 className="mt-2 text-lg font-semibold text-white">
              {title}
            </h2>

            <p className="mt-1 max-w-xl text-sm leading-6 text-zinc-300">
              {description}
            </p>
          </div>
        </div>

        <Link
          href={href}
          className="group inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-black transition hover:bg-orange-400"
        >
          {label}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </section>
  );
}

function SubscriptionCard({
  isPro,
  planLoaded,
}: {
  isPro: boolean;
  planLoaded: boolean;
}) {
  return (
    <section
      className={`rounded-2xl border p-5 sm:p-6 ${
        isPro
          ? "border-emerald-500/20 bg-emerald-500/[0.045]"
          : "border-white/[0.08] bg-[#0b0b0b]"
      }`}
    >
      <div className="flex items-start gap-4">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
            isPro
              ? "border-emerald-500/20 bg-emerald-500/[0.08] text-emerald-400"
              : "border-orange-500/20 bg-orange-500/[0.07] text-orange-400"
          }`}
        >
          {isPro ? (
            <BadgeCheck className="h-5 w-5" />
          ) : (
            <ShieldCheck className="h-5 w-5" />
          )}
        </span>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.17em] text-zinc-400">
            Subscription
          </p>

          <p className="mt-2 text-sm font-semibold text-white">
            {!planLoaded
              ? "Checking your plan..."
              : isPro
                ? "OffernHire Pro is active"
                : "OffernHire Free plan"}
          </p>

          <p className="mt-1 text-xs leading-5 text-zinc-400">
            {!planLoaded
              ? "Your plan details will appear shortly."
              : isPro
                ? "Your paid access is connected to this account."
                : "Upgrade when you need additional Pro tools and usage."}
          </p>

          {planLoaded && !isPro && (
            <Link
              href="/#pricing"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-orange-400 transition hover:text-orange-300"
            >
              View Pro plan
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

function PlanBadge({ isPro }: { isPro: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] ${
        isPro
          ? "border-emerald-500/25 bg-emerald-500/[0.08] text-emerald-300"
          : "border-white/[0.1] bg-white/[0.04] text-zinc-400"
      }`}
    >
      {isPro ? (
        <Crown className="h-3.5 w-3.5" />
      ) : (
        <ShieldCheck className="h-3.5 w-3.5" />
      )}

      {isPro ? "Pro active" : "Free plan"}
    </span>
  );
}

function QuickAction({
  href,
  title,
  description,
  icon,
}: {
  href: string;
  title: string;
  description: string;
  icon: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group rounded-2xl border border-white/[0.08] bg-[#0b0b0b] p-5 transition hover:border-orange-500/25 hover:bg-[#0e0e0e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
    >
      <div className="flex items-start justify-between gap-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-orange-500/15 bg-orange-500/[0.06] text-orange-400">
          {icon}
        </span>

        <ArrowRight className="h-4 w-4 text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-orange-400" />
      </div>

      <h2 className="mt-4 text-sm font-semibold text-white">
        {title}
      </h2>

      <p className="mt-1 text-xs leading-5 text-zinc-400">
        {description}
      </p>
    </Link>
  );
}

function DashboardMetric({
  label,
  value,
  description,
  icon,
}: {
  label: string;
  value: string | number;
  description: string;
  icon: ReactNode;
}) {
  return (
    <article className="rounded-2xl border border-white/[0.08] bg-[#0b0b0b] p-5">
      <div className="flex items-start justify-between gap-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-400">
          {label}
        </p>

        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-orange-500/15 bg-orange-500/[0.06] text-orange-400">
          {icon}
        </span>
      </div>

      <p className="mt-5 text-3xl font-semibold tracking-[-0.03em] text-white">
        {value}
      </p>

      <p className="mt-2 text-xs text-zinc-400">
        {description}
      </p>
    </article>
  );
}

function ReportCard({
  item,
  onOpen,
  onDelete,
}: {
  item: SavedReport;
  onOpen: (item: SavedReport) => void;
  onDelete: (item: SavedReport) => void;
}) {
  return (
    <article className="group rounded-[1.4rem] border border-white/[0.08] bg-[#0b0b0b] p-5 transition hover:border-orange-500/25 hover:bg-[#0e0e0e] sm:p-6">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <button
          type="button"
          onClick={() => onOpen(item)}
          className="flex min-w-0 flex-1 gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-orange-500/20 bg-orange-500/[0.07] text-orange-400">
            <FileText className="h-5 w-5" />
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-lg font-semibold text-white sm:text-xl">
              {item.resumeName || "Resume analysis"}
            </h3>

            <p className="mt-2 flex items-center gap-2 text-xs text-zinc-400">
              <CalendarDays className="h-3.5 w-3.5" />
              {formatDate(item.createdAt)}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <ScoreBadge
                label="ATS"
                value={formatScore(item.report?.atsScore)}
              />

              <ScoreBadge
                label="Recruiter"
                value={formatScore(
                  item.report?.recruiterScore
                )}
              />

              <ScoreBadge
                label="Hiring"
                value={
                  item.report?.hiringProbability || "N/A"
                }
              />
            </div>
          </div>
        </button>

        <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4 lg:border-0 lg:pt-0">
          <button
            type="button"
            onClick={() => onOpen(item)}
            className="group/open inline-flex min-h-10 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-orange-400 transition hover:text-orange-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
          >
            Open report

            <ArrowRight className="h-4 w-4 transition-transform group-hover/open:translate-x-0.5" />
          </button>

          <button
            type="button"
            aria-label={`Delete ${
              item.resumeName || "resume report"
            }`}
            onClick={() => onDelete(item)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/15 bg-red-500/[0.04] text-red-400 transition hover:border-red-500/30 hover:bg-red-500/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}

function JobCard({
  job,
  onDelete,
  onApply,
  tracking,
}: {
  job: SavedJob;
  onDelete: (job: SavedJob) => void;
  onApply: (job: SavedJob) => void;
  tracking: boolean;
}) {
  return (
    <article className="rounded-[1.4rem] border border-white/[0.08] bg-[#0b0b0b] p-5 transition hover:border-orange-500/25 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 gap-4">
          <CompanyMark company={job.company} />

          <div className="min-w-0">
            <p className="truncate text-xs font-semibold uppercase tracking-[0.16em] text-zinc-400">
              {job.company || "Company unavailable"}
            </p>

            <h3 className="mt-2 text-lg font-semibold text-white">
              {job.role || "Career opportunity"}
            </h3>
          </div>
        </div>

        <span className="shrink-0 rounded-full border border-orange-500/20 bg-orange-500/[0.07] px-3 py-1.5 text-xs font-semibold text-orange-300">
          {Math.round(job.match || 0)}% match
        </span>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <MetadataBadge
          icon={<MapPin className="h-3.5 w-3.5" />}
          label={job.location || "India"}
        />

        <MetadataBadge
          icon={
            <BriefcaseBusiness className="h-3.5 w-3.5" />
          }
          label={job.salary || "Salary not disclosed"}
        />
      </div>

      <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-5">
        <button
          type="button"
          onClick={() => onDelete(job)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/15 bg-red-500/[0.04] text-red-400 transition hover:border-red-500/30 hover:bg-red-500/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
          aria-label={`Remove ${
            job.role || "saved opportunity"
          }`}
        >
          <Trash2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onApply(job)}
          disabled={tracking}
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] px-4 py-2.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/[0.12] disabled:cursor-wait disabled:opacity-60"
        >
          {tracking ? "Adding..." : "I've Applied"}
        </button>

        {isValidExternalUrl(job.url) ? (
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-black transition hover:bg-orange-400"
          >
            View opportunity

            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </a>
        ) : (
          <span className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/[0.08] px-4 py-2.5 text-sm text-zinc-400">
            <CircleAlert className="h-4 w-4" />
            Link unavailable
          </span>
        )}
      </div>
    </article>
  );
}

function CareerProgress({
  averageAts,
  reportCount,
  jobCount,
}: {
  averageAts: number;
  reportCount: number;
  jobCount: number;
}) {
  const resumeProgress = Math.min(
    100,
    Math.max(0, averageAts)
  );

  const consistencyProgress = Math.min(
    100,
    reportCount * 10
  );

  const opportunityProgress = Math.min(
    100,
    jobCount * 20
  );

  return (
    <section className="mt-4 rounded-[1.4rem] border border-white/[0.08] bg-[#0b0b0b] p-5 sm:p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.17em] text-orange-400">
        Career progress
      </p>

      <div className="mt-5 space-y-5">
        <ProgressBar
          label="Average ATS strength"
          value={resumeProgress}
        />

        <ProgressBar
          label="Analysis consistency"
          value={consistencyProgress}
        />

        <ProgressBar
          label="Opportunity shortlist"
          value={opportunityProgress}
        />
      </div>

      <p className="mt-5 text-xs leading-5 text-zinc-400">
        Progress is calculated only from your saved resume
        reports and opportunities.
      </p>
    </section>
  );
}

function ProgressBar({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-4 text-xs">
        <span className="text-zinc-300">{label}</span>

        <span className="font-semibold text-zinc-300">
          {Math.round(value)}%
        </span>
      </div>

      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/[0.05]">
        <div
          className="h-full rounded-full bg-orange-500 transition-all duration-500"
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  count,
}: {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  count: number;
}) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-400">
          {eyebrow}
        </p>

        <h2
          id={id}
          className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl"
        >
          {title}
        </h2>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
          {description}
        </p>
      </div>

      <span className="self-start rounded-xl border border-white/[0.08] bg-[#0b0b0b] px-4 py-2 text-sm font-semibold text-zinc-400 sm:self-auto">
        {count} {count === 1 ? "item" : "items"}
      </span>
    </div>
  );
}

function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionHref,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel: string;
  actionHref: string;
}) {
  return (
    <div className="mt-5 rounded-[1.5rem] border border-dashed border-white/[0.1] bg-[#0b0b0b] px-5 py-12 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-orange-500/15 bg-orange-500/[0.06] text-orange-400">
        {icon}
      </span>

      <h3 className="mt-5 text-lg font-semibold text-white">
        {title}
      </h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-400">
        {description}
      </p>

      <Link
        href={actionHref}
        className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-black transition hover:bg-orange-400"
      >
        {actionLabel}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

function LoadingCards() {
  return (
    <div
      className="mt-5 grid gap-4"
      aria-label="Loading dashboard content"
    >
      {[1, 2].map((item) => (
        <div
          key={item}
          className="h-32 animate-pulse rounded-[1.4rem] border border-white/[0.07] bg-[#0b0b0b]"
        />
      ))}
    </div>
  );
}

function ScoreBadge({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <span className="rounded-lg border border-white/[0.08] bg-black/25 px-3 py-1.5 text-xs text-zinc-300">
      {label}:{" "}
      <strong className="font-semibold text-zinc-300">
        {value}
      </strong>
    </span>
  );
}

function MetadataBadge({
  icon,
  label,
}: {
  icon: ReactNode;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-black/25 px-3 py-1.5 text-xs text-zinc-300">
      {icon}
      {label}
    </span>
  );
}

function CompanyMark({ company }: { company: string }) {
  const initials = company
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-orange-500/20 bg-orange-500/[0.07] text-sm font-semibold text-orange-300">
      {initials || "CO"}
    </div>
  );
}

function safeParseArray<T>(value: string | null): T[] {
  if (!value) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function formatScore(score?: number) {
  return typeof score === "number" &&
    Number.isFinite(score)
    ? `${Math.round(score)}`
    : "N/A";
}

function formatChange(change: number) {
  if (change > 0) {
    return `+${change}`;
  }

  return `${change}`;
}

function getDateValue(value: string) {
  const date = new Date(value);
  const timestamp = date.getTime();

  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function isValidExternalUrl(value: string) {
  if (!value) {
    return false;
  }

  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" ||
      url.protocol === "http:"
    );
  } catch {
    return false;
  }
}