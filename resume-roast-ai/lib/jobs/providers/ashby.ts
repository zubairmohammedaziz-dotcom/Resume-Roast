import type { ProviderJob, ProviderSearchPlan } from "./types";

type Board = { slug: string; companyName: string };
type Item = Record<string, unknown>;

const clean = (v: unknown) =>
  typeof v === "string" ? v.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() : "";

function safeUrl(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
}

function matches(job: ProviderJob, plans: ProviderSearchPlan[]) {
  if (!plans.length) return true;
  const text = `${job.role} ${job.description}`.toLowerCase();
  return plans.some((p) => {
    const terms = p.query.toLowerCase().split(/\s+/).filter((x) => x.length > 2);
    return (!terms.length || terms.filter((x) => text.includes(x)).length >= Math.min(2, terms.length))
      && (p.workMode !== "remote" || job.workMode === "remote");
  });
}

export async function fetchAshbyJobs(boards: Board[], plans: ProviderSearchPlan[]): Promise<ProviderJob[]> {
  const results = await Promise.all(boards.map(async (board) => {
    try {
      const response = await fetch(
        `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(board.slug)}?includeCompensation=true`,
        { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(12000), next: { revalidate: 3600 } },
      );
      if (!response.ok) return [];
      const payload = await response.json() as { jobs?: Item[] };
      return (Array.isArray(payload.jobs) ? payload.jobs : []).flatMap((item): ProviderJob[] => {
        if (item.isListed === false) return [];
        const role = clean(item.title);
        const url = clean(item.jobUrl || item.applyUrl);
        if (!role || !safeUrl(url)) return [];
        const location = clean(item.location) || "Not specified";
        const description = clean(item.descriptionPlain || item.descriptionHtml);
        const workplace = clean(item.workplaceType);
        const combined = `${workplace} ${role} ${description} ${location}`.toLowerCase();
        const workMode = /remote|work from home|anywhere/.test(combined)
          ? "remote" : /hybrid/.test(combined) ? "hybrid" : "onsite";
        const job: ProviderJob = {
          id: `ashby:${clean(item.id) || url}`,
          company: board.companyName,
          role,
          location,
          salary: "Not disclosed",
          salaryMin: null,
          salaryMax: null,
          salaryIsPredicted: false,
          description,
          source: "Ashby",
          url,
          postedAt: clean(item.publishedAt),
          employmentType: clean(item.employmentType) || "Not specified",
          workMode,
          category: clean(item.department) || clean(item.team) || "General",
        };
        return matches(job, plans) ? [job] : [];
      });
    } catch (error) {
      console.warn("Ashby board fetch failed:", board.slug, error);
      return [];
    }
  }));
  return results.flat();
}
