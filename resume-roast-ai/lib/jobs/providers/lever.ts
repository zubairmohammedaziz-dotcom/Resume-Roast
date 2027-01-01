import type { ProviderJob, ProviderSearchPlan } from "./types";

type Board = { slug: string; companyName: string };
type Item = Record<string, unknown>;

const clean = (v: unknown) =>
  typeof v === "string" ? v.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim() : "";

const safeUrl = (v: string) => {
  try {
    const u = new URL(v);
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
};

function matches(job: ProviderJob, plans: ProviderSearchPlan[]) {
  if (!plans.length) return true;
  const text = `${job.role} ${job.description}`.toLowerCase();
  return plans.some((p) => {
    const terms = p.query.toLowerCase().split(/\s+/).filter((x) => x.length > 2);
    const roleMatch = !terms.length || terms.filter((x) => text.includes(x)).length >= Math.min(2, terms.length);
    return roleMatch && (p.workMode !== "remote" || job.workMode === "remote");
  });
}

export async function fetchLeverJobs(boards: Board[], plans: ProviderSearchPlan[]): Promise<ProviderJob[]> {
  const results = await Promise.all(boards.map(async (board) => {
    try {
      const response = await fetch(
        `https://api.lever.co/v0/postings/${encodeURIComponent(board.slug)}?mode=json`,
        { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(12000), next: { revalidate: 3600 } },
      );
      if (!response.ok) return [];
      const data = await response.json() as Item[];
      return (Array.isArray(data) ? data : []).flatMap((item): ProviderJob[] => {
        const role = clean(item.text);
        const url = clean(item.hostedUrl || item.applyUrl);
        if (!role || !safeUrl(url)) return [];
        const categories = item.categories && typeof item.categories === "object"
          ? item.categories as Item : {};
        const location = clean(categories.location) || "Not specified";
        const description = clean(item.descriptionPlain || item.description);
        const workplace = clean(item.workplaceType);
        const combined = `${role} ${description} ${location} ${workplace}`.toLowerCase();
        const workMode = /remote|work from home|anywhere/.test(combined)
          ? "remote" : /hybrid/.test(combined) ? "hybrid" : "onsite";
        const commitment = clean(categories.commitment);
        const job: ProviderJob = {
          id: `lever:${clean(item.id) || url}`,
          company: board.companyName,
          role,
          location,
          salary: "Not disclosed",
          salaryMin: null,
          salaryMax: null,
          salaryIsPredicted: false,
          description,
          source: "Lever",
          url,
          postedAt: item.createdAt ? new Date(Number(item.createdAt)).toISOString() : "",
          employmentType: commitment || "Not specified",
          workMode,
          category: clean(categories.team) || clean(categories.department) || "General",
        };
        return matches(job, plans) ? [job] : [];
      });
    } catch (error) {
      console.warn("Lever board fetch failed:", board.slug, error);
      return [];
    }
  }));
  return results.flat();
}
