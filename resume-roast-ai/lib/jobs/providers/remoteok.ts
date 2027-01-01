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

export async function fetchRemoteOKJobs(plans: ProviderSearchPlan[]): Promise<ProviderJob[]> {
  try {
    const response = await fetch("https://remoteok.com/api", {
      headers: { Accept: "application/json", "User-Agent": "OffernHire/1.0" },
      signal: AbortSignal.timeout(12000),
      next: { revalidate: 3600 },
    });
    if (!response.ok) return [];
    const data = await response.json() as Item[];
    return (Array.isArray(data) ? data.slice(1) : []).flatMap((item): ProviderJob[] => {
      const role = clean(item.position);
      const url = clean(item.url);
      if (!role || !url.startsWith("https://")) return [];
      const description = clean(item.description);
      const location = clean(item.location) || "Remote";
      const job: ProviderJob = {
        id: `remoteok:${clean(item.id) || url}`,
        company: clean(item.company) || "Employer not listed",
        role,
        location,
        salary: clean(item.salary) || "Not disclosed",
        salaryMin: null,
        salaryMax: null,
        salaryIsPredicted: false,
        description,
        source: "RemoteOK",
        url,
        postedAt: clean(item.date),
        employmentType: "Not specified",
        workMode: "remote",
        category: Array.isArray(item.tags) ? item.tags.map(clean).filter(Boolean).join(", ") : "Remote",
      };
      return matches(job, plans) ? [job] : [];
    });
  } catch (error) {
    console.warn("RemoteOK feed fetch failed:", error);
    return [];
  }
}
