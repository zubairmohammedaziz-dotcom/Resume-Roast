import type { ProviderJob, ProviderSearchPlan } from "./types";

type Item = Record<string, unknown>;
const clean = (v: unknown) =>
  typeof v === "string" ? v.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() : "";

function matches(job: ProviderJob, plans: ProviderSearchPlan[]) {
  if (!plans.length) return true;
  return plans.some((p) => {
    const text = `${job.role} ${job.description}`.toLowerCase();
    const terms = p.query.toLowerCase().split(/\s+/).filter((x) => x.length > 2);
    return !terms.length || terms.filter((x) => text.includes(x)).length >= Math.min(2, terms.length);
  });
}

export async function fetchRemotiveJobs(plans: ProviderSearchPlan[]): Promise<ProviderJob[]> {
  try {
    const response = await fetch("https://remotive.com/api/remote-jobs", {
      headers: { Accept: "application/json", "User-Agent": "OffernHire/1.0" },
      signal: AbortSignal.timeout(12000),
      next: { revalidate: 21600 },
    });
    if (!response.ok) return [];
    const payload = await response.json() as { jobs?: Item[] };
    return (Array.isArray(payload.jobs) ? payload.jobs : []).flatMap((item): ProviderJob[] => {
      const role = clean(item.title);
      const url = clean(item.url);
      if (!role || !url.startsWith("https://")) return [];
      const description = clean(item.description);
      const job: ProviderJob = {
        id: `remotive:${clean(item.id) || url}`,
        company: clean(item.company_name) || "Employer not listed",
        role,
        location: clean(item.candidate_required_location) || "Remote",
        salary: clean(item.salary) || "Not disclosed",
        salaryMin: null,
        salaryMax: null,
        salaryIsPredicted: false,
        description,
        source: "Remotive",
        url,
        postedAt: clean(item.publication_date),
        employmentType: clean(item.job_type) || "Not specified",
        workMode: "remote",
        category: clean(item.category) || "Remote",
      };
      return matches(job, plans) ? [job] : [];
    });
  } catch (error) {
    console.warn("Remotive feed fetch failed:", error);
    return [];
  }
}
