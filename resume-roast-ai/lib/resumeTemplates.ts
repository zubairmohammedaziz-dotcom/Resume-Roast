export type ResumeTemplateId =
  | "graduate-classic" | "modern-starter" | "academic-projects"
  | "professional-entry" | "skills-first" | "minimalist"
  | "corporate-pro" | "achievement-driven" | "technical-specialist"
  | "senior-leadership" | "premium-professional" | "technical-leadership"
  | "executive-classic" | "boardroom-executive" | "strategic-leader";

export type ResumeTemplate = {
  id: ResumeTemplateId;
  name: string;
  stage: string;
  accent: string;
  description: string;
  layout: string;
  header: "center" | "left" | "band" | "split" | "executive";
  section: "rule" | "bar" | "caps" | "numbered" | "boxed" | "underline";
  skills: "chips" | "columns" | "inline" | "ranked";
  density: "airy" | "balanced" | "compact";
  order: ("summary" | "experience" | "skills" | "projects" | "certifications" | "education")[];
};

const commonOrder: ResumeTemplate["order"] = ["summary","experience","skills","projects","certifications","education"];

export const RESUME_TEMPLATES: ResumeTemplate[] = [
  {id:"graduate-classic",name:"Graduate Classic",stage:"Fresher & Graduate",accent:"#23466B",layout:"graduate-classic",header:"center",section:"rule",skills:"chips",density:"airy",order:["summary","education","projects","skills","certifications","experience"],description:"Education-first academic layout with a centered identity and clear section rules."},
  {id:"modern-starter",name:"Modern Starter",stage:"Fresher & Graduate",accent:"#087E8B",layout:"modern-starter",header:"band",section:"bar",skills:"columns",density:"balanced",order:["summary","skills","projects","education","experience","certifications"],description:"Contemporary colour-band header with a compact two-column skills treatment."},
  {id:"academic-projects",name:"Academic & Projects",stage:"Fresher & Graduate",accent:"#5B4B8A",layout:"academic-projects",header:"left",section:"numbered",skills:"columns",density:"balanced",order:["education","projects","skills","summary","experience","certifications"],description:"Research and project-led structure that places academic evidence first."},
  {id:"professional-entry",name:"Professional Entry",stage:"Entry-Level",accent:"#245A45",layout:"professional-entry",header:"left",section:"underline",skills:"chips",density:"balanced",order:commonOrder,description:"Balanced single-column format for early-career professional experience."},
  {id:"skills-first",name:"Skills First",stage:"Entry-Level",accent:"#176B87",layout:"skills-first",header:"split",section:"boxed",skills:"ranked",density:"compact",order:["skills","summary","experience","projects","education","certifications"],description:"Skills-led split header and compact capability blocks for transferable strengths."},
  {id:"minimalist",name:"Minimalist",stage:"Entry-Level",accent:"#4B5563",layout:"minimalist",header:"left",section:"caps",skills:"inline",density:"airy",order:["summary","experience","education","skills","projects","certifications"],description:"Quiet monochrome typography, generous whitespace and minimal decoration."},
  {id:"corporate-pro",name:"Corporate Pro",stage:"Mid-Level",accent:"#1E3A5F",layout:"corporate-pro",header:"left",section:"rule",skills:"columns",density:"balanced",order:["summary","experience","skills","education","projects","certifications"],description:"Traditional corporate chronology with structured section hierarchy."},
  {id:"achievement-driven",name:"Achievement Driven",stage:"Mid-Level",accent:"#9A5B18",layout:"achievement-driven",header:"band",section:"boxed",skills:"chips",density:"balanced",order:["summary","experience","projects","skills","education","certifications"],description:"Outcome-focused presentation with framed achievement sections."},
  {id:"technical-specialist",name:"Technical Specialist",stage:"Mid-Level",accent:"#285B9A",layout:"technical-specialist",header:"split",section:"numbered",skills:"columns",density:"compact",order:["skills","summary","experience","projects","certifications","education"],description:"Technical skills and project depth lead the document."},
  {id:"senior-leadership",name:"Senior Leadership",stage:"Senior Professional",accent:"#344054",layout:"senior-leadership",header:"executive",section:"underline",skills:"inline",density:"airy",order:["summary","experience","skills","education","projects","certifications"],description:"Leadership narrative with spacious chronology and restrained executive styling."},
  {id:"premium-professional",name:"Premium Professional",stage:"Senior Professional",accent:"#80552B",layout:"premium-professional",header:"split",section:"bar",skills:"chips",density:"airy",order:["summary","experience","projects","skills","education","certifications"],description:"Premium split identity block with refined section bars and whitespace."},
  {id:"technical-leadership",name:"Technical Leadership",stage:"Senior Professional",accent:"#174B63",layout:"technical-leadership",header:"left",section:"boxed",skills:"columns",density:"balanced",order:["summary","skills","experience","projects","education","certifications"],description:"Architecture and delivery leadership with capability blocks and project emphasis."},
  {id:"executive-classic",name:"Executive Classic",stage:"Executive & Leadership",accent:"#26364A",layout:"executive-classic",header:"executive",section:"caps",skills:"inline",density:"airy",order:["summary","experience","education","skills","projects","certifications"],description:"Formal executive profile with classic typography and a board-ready narrative."},
  {id:"boardroom-executive",name:"Boardroom Executive",stage:"Executive & Leadership",accent:"#6B4E71",layout:"boardroom-executive",header:"band",section:"numbered",skills:"ranked",density:"balanced",order:["summary","skills","experience","education","projects","certifications"],description:"Distinctive executive band header and numbered strategic sections."},
  {id:"strategic-leader",name:"Strategic Leader",stage:"Executive & Leadership",accent:"#7A3E35",layout:"strategic-leader",header:"split",section:"boxed",skills:"chips",density:"balanced",order:["summary","experience","projects","skills","education","certifications"],description:"Transformation-led executive layout that foregrounds strategic outcomes."}
];

export function getResumeTemplate(id?: string): ResumeTemplate {
  return RESUME_TEMPLATES.find((template) => template.id === id) || RESUME_TEMPLATES[0];
}

// Record counts are not years of experience. Do not infer seniority from the number of records.
export function recommendResumeTemplate(experienceCount = 0, educationCount = 0, projectCount = 0): ResumeTemplateId {
  if (projectCount > 0 && experienceCount === 0) return "academic-projects";
  if (educationCount > 0 && experienceCount === 0) return "graduate-classic";
  return "professional-entry";
}


export type ResumeFontFamily = "Arial" | "Georgia" | "Trebuchet MS";

export function getResumeFontFamily(id?: string): ResumeFontFamily {
  const serifTemplates = [
    "academic-projects",
    "minimalist",
    "senior-leadership",
    "executive-classic",
    "strategic-leader",
  ];

  const modernTemplates = [
    "modern-starter",
    "skills-first",
    "achievement-driven",
    "premium-professional",
    "boardroom-executive",
  ];

  if (serifTemplates.includes(id || "")) return "Georgia";
  if (modernTemplates.includes(id || "")) return "Trebuchet MS";
  return "Arial";
}
