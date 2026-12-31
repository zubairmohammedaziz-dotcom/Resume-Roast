import type { ProviderJob, ProviderSearchPlan } from "./types";

type Item = Record<string, unknown>;

const clean = (value: unknown): string =>
  typeof value === "string"
    ? value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
    : "";

const numberOrNull = (value: unknown): number | null => {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
};

function safeUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password;
  } catch {
    return false;
  }
}

function detectMode(item: Item, description: string, location: string):
  "remote" | "hybrid" | "onsite" {
  if (item.job_is_remote === true || item.job_work_from_home === true) {
    return "remote";
  }

  const text = `${clean(item.job_title)} ${description} ${location}`.toLowerCase();
  if (/\bhybrid\b/.test(text)) return "hybrid";
  return "onsite";
}

function matchesRole(job: ProviderJob, plans: ProviderSearchPlan[]): boolean {
  if (!plans.length) return true;

  const text = `${job.role} ${job.description}`.toLowerCase();

  return plans.some((plan) => {
    const terms = plan.query.toLowerCase()
      .replace(/\b(remote|hybrid|onsite)\b/g, "")
      .split(/\s+/)
      .filter((term) => term.length > 2);

    if (!terms.length) return true;

    const matched = terms.filter((term) => text.includes(term)).length;
    return matched >= Math.min(1, terms.length);
  });
}
export async function fetchJSearchJobs(
  plans: ProviderSearchPlan[],
  countryCode: string,
  countryName: string,
): Promise<ProviderJob[]> {
  const apiKey = process.env.JSEARCH_API_KEY;
  if (!apiKey) return [];

  const queries = [...new Set(
    plans.map((plan) =>
      plan.query.replace(/\s+(remote|hybrid)$/i, "").trim()
    ).filter(Boolean),
  )].slice(0, 4);

  const results = await Promise.all(queries.map(async (roleQuery) => {
    const params = new URLSearchParams({
      query: `${roleQuery} in ${countryName}`,
      num_pages: "1",
      country: countryCode,
    });

    try {
      const response = await fetch(
        `https://jsearch.p.rapidapi.com/search-v2?${params.toString()}`,
        {
          headers: {
            "X-RapidAPI-Key": apiKey,
            "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
            Accept: "application/json",
          },
          signal: AbortSignal.timeout(15000),
          cache: "no-store",
        },
      );

      if (!response.ok) {
        console.error("JSearch request failed:", {
          status: response.status,
          query: roleQuery,
        });
        return [];
      }

      const payload = await response.json() as {
        data?: { jobs?: Item[]; cursor?: string | null };
      };
      const items = Array.isArray(payload.data?.jobs)
        ? payload.data.jobs
        : [];

      return items.flatMap((item): ProviderJob[] => {
        const role = clean(item.job_title);
        const company = clean(item.employer_name);
        const description = clean(item.job_description);
        const city = clean(item.job_city);
        const state = clean(item.job_state);
        const listedCountry = clean(item.job_country);
        const location = [city, state, listedCountry].filter(Boolean).join(", ")
          || countryName;

        const rawCountry = listedCountry.toLowerCase();
        const countryMatches =
          !rawCountry ||
          rawCountry === countryCode.toLowerCase() ||
          rawCountry === countryName.toLowerCase();

        const url = clean(item.job_apply_link) ||
          clean(item.job_google_link);

        if (!role || !safeUrl(url) || !countryMatches) return [];

        const salaryMin = numberOrNull(item.job_min_salary);
        const salaryMax = numberOrNull(item.job_max_salary);
        const mode = detectMode(item, description, location);

        const job: ProviderJob = {
          id: `jsearch:${clean(item.job_id) || url}`,
          company: company || "Employer not listed",
          role,
          location,
          salary: clean(item.job_salary) || "Not disclosed",
          salaryMin,
          salaryMax,
          salaryIsPredicted: false,
          description,
          source: "JSearch",
          url,
          postedAt: clean(item.job_posted_at_datetime_utc),
          employmentType: clean(item.job_employment_type) || "Not specified",
          workMode: mode,
          category: clean(item.job_category) || clean(item.job_publisher) || "General",
        };

        return matchesRole(job, plans) ? [job] : [];
      });
    } catch (error) {
      console.warn("JSearch request error:", {
        query: roleQuery,
        error: error instanceof Error ? error.message : String(error),
      });
      return [];
    }
  }));

  return results.flat();
}
