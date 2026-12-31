import {
  AlignmentType, BorderStyle, Document, HeadingLevel, Packer, Paragraph,
  TextRun,
} from "docx";
import { getResumeTemplate, getResumeFontFamily } from "./resumeTemplates";

type ResumeDocxData = {
  candidateName?: string; headline?: string;
  contact?: { email?: string; phone?: string; location?: string; linkedin?: string };
  tailoredSummary?: string; tailoredBullets?: string[]; tailoredSkills?: string[];
  experience?: { jobTitle?: string; company?: string; duration?: string; bullets?: string[] }[];
  education?: { degree?: string; college?: string; year?: string }[];
  certifications?: string[]; projects?: { title?: string; description?: string }[]; templateId?: string;
};

export async function downloadResumeDocx(data: ResumeDocxData) {
  const template = getResumeTemplate(data.templateId);
  const color = template.accent.slice(1);
  const align = template.header === "center" ? AlignmentType.CENTER : AlignmentType.LEFT;
  const tight = template.density === "compact";
  const children: Paragraph[] = [];
  const addText = (text: string, options: any = {}) =>
    new Paragraph({ children: [new TextRun({ text, ...options })], spacing: { after: tight ? 50 : 90 } });

  children.push(new Paragraph({
    alignment: align,
    children: [new TextRun({ text: data.candidateName || "Candidate Name", bold: true, size: template.header === "executive" ? 38 : 34, color, allCaps: template.header !== "split" })],
    spacing: { after: 90 },
    border: template.header === "band" ? { bottom: { color, style: BorderStyle.SINGLE, size: 22, space: 8 } } : undefined,
  }));
  if (data.headline) children.push(new Paragraph({
    alignment: align, children: [new TextRun({ text: data.headline, bold: true, size: 22, color: "475569" })],
    spacing: { after: 90 },
  }));
  const contact = [data.contact?.location, data.contact?.email, data.contact?.phone, data.contact?.linkedin].filter(Boolean).join("  |  ");
  if (contact) children.push(new Paragraph({ alignment: align, children: [new TextRun({ text: contact, size: 17, color: "64748B" })], spacing: { after: 220 } }));

  const addSection = (title: string, index: number) => {
    const prefix = template.section === "numbered" ? `${String(index).padStart(2,"0")}  /  ` : "";
    const border = template.section === "boxed"
      ? { top: { color, style: BorderStyle.SINGLE, size: 5, space: 4 }, bottom: { color, style: BorderStyle.SINGLE, size: 5, space: 4 }, left: { color, style: BorderStyle.SINGLE, size: 10, space: 5 } }
      : { bottom: { color, style: BorderStyle.SINGLE, size: template.section === "bar" ? 14 : 6, space: 5 } };
    children.push(new Paragraph({
      children: [new TextRun({ text: `${prefix}${title.toUpperCase()}`, bold: true, color, size: template.section === "caps" ? 18 : 19, characterSpacing: template.section === "caps" ? 28 : 8 })],
      heading: HeadingLevel.HEADING_2,
      spacing: { before: tight ? 150 : template.density === "airy" ? 300 : 220, after: 100 },
      border,
    }));
  };
  const addBullet = (text: string) => children.push(new Paragraph({
    text, bullet: { level: 0 }, indent: { left: 360, hanging: 180 },
    spacing: { after: tight ? 35 : 65, line: template.density === "airy" ? 300 : 270 },
  }));

  const sectionWriters: Record<string, () => void> = {
    summary: () => {
      if (!data.tailoredSummary) return;
      addSection("Professional Summary", template.order.indexOf("summary")+1);
      children.push(new Paragraph({ text: data.tailoredSummary, spacing: { after: 100, line: template.density === "airy" ? 300 : 270 } }));
    },
    experience: () => {
      if (!data.experience?.length && !data.tailoredBullets?.length) return;
      addSection("Professional Experience", template.order.indexOf("experience")+1);
      for (const item of data.experience || []) {
        children.push(new Paragraph({ children: [new TextRun({ text: item.jobTitle || "Role", bold: true, size: 21 }), new TextRun({ text: item.duration ? `  |  ${item.duration}` : "", color: "64748B", size: 17 })], spacing: { before: 80, after: 35 } }));
        if (item.company) children.push(addText(item.company, { italics: true, color: "475569", size: 18 }));
        for (const bullet of item.bullets || []) addBullet(bullet);
      }
      if (!data.experience?.length) for (const bullet of data.tailoredBullets || []) addBullet(bullet);
    },
    skills: () => {
      if (!data.tailoredSkills?.length) return;
      addSection("Core Skills", template.order.indexOf("skills")+1);
      if (template.skills === "inline") children.push(addText(data.tailoredSkills.join("  •  "), { size: 18 }));
      else if (template.skills === "ranked") data.tailoredSkills.forEach((s,i)=>children.push(addText(`${String(i+1).padStart(2,"0")}   ${s}`, { bold: true, color })));
      else data.tailoredSkills.forEach(addBullet);
    },
    projects: () => {
      if (!data.projects?.length) return;
      addSection("Selected Projects", template.order.indexOf("projects")+1);
      for (const project of data.projects) {
        if (project.title) children.push(addText(project.title, { bold: true, size: 20 }));
        if (project.description) children.push(new Paragraph({ text: project.description, spacing: { after: 100, line: 270 } }));
      }
    },
    certifications: () => {
      if (!data.certifications?.length) return;
      addSection("Certifications", template.order.indexOf("certifications")+1);
      data.certifications.forEach(addBullet);
    },
    education: () => {
      if (!data.education?.length) return;
      addSection("Education", template.order.indexOf("education")+1);
      for (const item of data.education) children.push(new Paragraph({
        children: [new TextRun({ text: item.degree || "", bold: true }), new TextRun({ text: [item.college,item.year].filter(Boolean).join("  |  ") ? `  —  ${[item.college,item.year].filter(Boolean).join("  |  ")}` : "", color: "475569" })],
        spacing: { after: 90 },
      }));
    },
  };
  const sidebar = ["skills","education","certifications"];
  const useSidebar = ["skills-first","technical-specialist","boardroom-executive"].includes(template.id);
  for (const key of template.order) {
    if (useSidebar && sidebar.includes(key)) continue;
    sectionWriters[key]();
  }
  if (useSidebar) {
    for (const key of sidebar) sectionWriters[key]();
  }

  const doc = new Document({
    creator: "OffernHire",
    title: `${data.candidateName || "Candidate"} Resume`,
    sections: [{
      properties: { page: { margin: { top: (tight ? 792 : 1008), right: 1008, bottom: (tight ? 792 : 1008), left: 1008 } } },
      children,
    }],
    styles: { default: { document: { run: { font: getResumeFontFamily(template.id), size: 20 } } } },
  });
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${(data.candidateName || "Candidate").replace(/[^a-z0-9_-]/gi, "_")}_Resume.docx`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
