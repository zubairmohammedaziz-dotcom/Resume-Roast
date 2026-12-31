export type ProviderSource =
  | "Adzuna"
  | "Jooble"
  | "Greenhouse"
  | "Lever"
  | "Ashby"
  | "RemoteOK"
  | "Remotive"
  | "JSearch";

export type ProviderSearchPlan = {
  query: string;
  location: string;
  workMode: "onsite" | "hybrid" | "remote" | "any";
  employmentType:
    | "full_time"
    | "part_time"
    | "contract"
    | "internship"
    | "any";
};

export type ProviderJob = {
  id: string;
  company: string;
  role: string;
  location: string;
  salary: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryIsPredicted: boolean;
  description: string;
  source: ProviderSource;
  url: string;
  postedAt: string;
  employmentType: string;
  workMode: "onsite" | "hybrid" | "remote";
  category: string;
};
