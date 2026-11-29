import type {
  ProviderJob,
  ProviderSearchPlan,
} from "./types";

export type GreenhouseBoard = {
  boardToken: string;
  companyName: string;
};

type GreenhouseJob = {
  id?: number;
  title?: string;
  location?: { name?: string };
  absolute_url?: string;
  content?: string;
  updated_at?: string;
  departments?: Array<{ name?: string }>;
};

type GreenhouseResponse = {
  jobs?: GreenhouseJob[];
};

const REQUEST_TIMEOUT_MS = 12_000;
const MAX_CONCURRENT_BOARDS = 8;

function clean(value: unknown): string {
  return typeof value === "string"
    ? value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
    : "";
}

function safeJobUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();

    return (
      url.protocol === "https:" &&
      Boolean(hostname) &&
      !url.username &&
      !url.password &&
      hostname !== "localhost" &&
      hostname !== "127.0.0.1" &&
      hostname !== "::1" &&
      !hostname.endsWith(".localhost")
    );
  } catch {
    return false;
  }
}

function detectWorkMode(
  value: string,
): "onsite" | "hybrid" | "remote" {
  const normalized = value.toLowerCase();

  if (
    [
      "remote",
      "work from home",
      "work at home",
      "home based",
      "wfh",
      "anywhere in india",
    ].some((term) => normalized.includes(term))
  ) {
    return "remote";
  }

  if (
    ["hybrid", "flexible workplace"].some((term) =>
      normalized.includes(term),
    )
  ) {
    return "hybrid";
  }

  return "onsite";
}

function matchesPlan(
  job: ProviderJob,
  plans: ProviderSearchPlan[],
): boolean {
  if (!plans.length) return true;

  const searchable =
    `${job.role} ${job.description}`.toLowerCase();

  return plans.some((plan) => {
    const terms = plan.query
      .toLowerCase()
      .split(/\s+/)
      .filter((term) => term.length > 2);

    const matchingTerms = terms.filter((term) =>
      searchable.includes(term),
    );

    const roleMatch =
      terms.length === 0 ||
      matchingTerms.length >= Math.min(2, terms.length);

    const remoteMatch =
      plan.workMode !== "remote" ||
      job.workMode === "remote";

    return roleMatch && remoteMatch;
  });
}

async function fetchBoard(
  boardToken: string,
): Promise<GreenhouseJob[]> {
  const token = boardToken.trim();

  if (!/^[a-zA-Z0-9_-]+$/.test(token)) return [];

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    REQUEST_TIMEOUT_MS,
  );

  try {
    const endpoint =
      `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(token)}/jobs?content=true`;

    const response = await fetch(endpoint, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      console.warn("Greenhouse board request failed:", {
        board: token,
        status: response.status,
      });
      return [];
    }

    const data = (await response.json()) as GreenhouseResponse;
    return Array.isArray(data.jobs) ? data.jobs : [];
  } catch (error) {
    console.warn("Greenhouse board request error:", {
      board: token,
      error: error instanceof Error ? error.message : String(error),
    });
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeJob(
  item: GreenhouseJob,
  board: GreenhouseBoard,
): ProviderJob | null {
  const role = clean(item.title);
  const url = clean(item.absolute_url);

  if (!role || !safeJobUrl(url)) return null;

  const location = clean(item.location?.name) || "Not specified";
  const description = clean(item.content);
  const category =
    item.departments
      ?.map((department) => clean(department.name))
      .filter(Boolean)
      .join(", ") || "General";

  return {
    id: `greenhouse:${board.boardToken}:${item.id ?? url}`,
    company: board.companyName,
    role,
    location,
    salary: "Not disclosed",
    salaryMin: null,
    salaryMax: null,
    salaryIsPredicted: false,
    description,
    source: "Greenhouse",
    url,
    postedAt: clean(item.updated_at),
    employmentType: "Not specified",
    workMode: detectWorkMode(
      `${role} ${description} ${location}`,
    ),
    category,
  };
}

export async function fetchGreenhouseJobs(
  boards: GreenhouseBoard[],
  plans: ProviderSearchPlan[],
): Promise<ProviderJob[]> {
  const uniqueBoards = [
    ...new Map(
      boards
        .filter(
          (board) =>
            board.boardToken.trim() &&
            board.companyName.trim(),
        )
        .map((board) => [board.boardToken, board]),
    ).values(),
  ];

  const results: ProviderJob[] = [];

  for (
    let index = 0;
    index < uniqueBoards.length;
    index += MAX_CONCURRENT_BOARDS
  ) {
    const batch = uniqueBoards.slice(
      index,
      index + MAX_CONCURRENT_BOARDS,
    );

    const batches = await Promise.all(
      batch.map(async (board) => {
        const jobs = await fetchBoard(board.boardToken);

        return jobs
          .map((job) => normalizeJob(job, board))
          .filter((job): job is ProviderJob => Boolean(job))
          .filter((job) => matchesPlan(job, plans));
      }),
    );

    results.push(...batches.flat());
  }

  return results;
}
