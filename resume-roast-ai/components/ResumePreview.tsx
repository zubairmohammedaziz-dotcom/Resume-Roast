import { RESUME_TEMPLATES, getResumeTemplate, type ResumeTemplateId } from "../lib/resumeTemplates";

type ExperienceItem = { jobTitle?: string; company?: string; duration?: string; bullets?: string[] };
type EducationItem = { degree?: string; college?: string; year?: string };
type ProjectItem = { title?: string; description?: string };

type Props = {
  templateId?: ResumeTemplateId;
  onTemplateChange?: (id: ResumeTemplateId) => void;
  name?: string;
  headline?: string;
  contact?: { email?: string; phone?: string; location?: string; linkedin?: string };
  summary: string;
  bullets: string[];
  skills: string[];
  experience?: ExperienceItem[];
  education?: EducationItem[];
  certifications?: string[];
  projects?: ProjectItem[];
};

export default function ResumePreview({
  name = "Candidate Name", headline = "Professional Candidate", contact = {},
  summary, bullets, skills, experience = [], education = [], certifications = [],
  projects = [], templateId = "graduate-classic", onTemplateChange,
}: Props) {
  const template = getResumeTemplate(templateId);
  const contactItems = [contact.location, contact.email, contact.phone, contact.linkedin].filter(Boolean);
  const structuredExperience = experience.filter((item) => item.jobTitle || item.company || item.duration || item.bullets?.length);
  const sectionStyle: React.CSSProperties = template.section === "bar"
    ? { background: `${template.accent}10`, borderLeft: `4px solid ${template.accent}`, padding: "7px 10px" }
    : template.section === "boxed"
      ? { border: `1px solid ${template.accent}55`, borderRadius: 5, padding: "8px 10px" }
      : template.section === "numbered"
        ? { borderBottom: `2px solid ${template.accent}`, paddingBottom: 5 }
        : template.section === "caps"
          ? { borderBottom: "1px solid #CBD5E1", paddingBottom: 5, letterSpacing: "0.22em" }
          : template.section === "underline"
            ? { borderBottom: `1px solid ${template.accent}99`, paddingBottom: 5 }
            : { borderBottom: `1px solid ${template.accent}66`, paddingBottom: 5 };
  const density = template.density === "airy" ? "25px" : template.density === "compact" ? "13px" : "19px";

  const renderSection = (key: (typeof template.order)[number]) => {
    const heading = ({summary:"Professional Summary",experience:"Professional Experience",skills:"Core Skills",projects:"Selected Projects",certifications:"Certifications",education:"Education"} as const)[key];
    let content: React.ReactNode = null;
    if (key === "summary" && summary) content = <p style={{lineHeight:1.7}} className="text-[11px] text-slate-700">{summary}</p>;
    if (key === "experience" && (structuredExperience.length || bullets.length)) content = structuredExperience.length ? <div className="space-y-4">{structuredExperience.map((item,i)=><div key={`${item.company}-${item.jobTitle}-${i}`} className="break-inside-avoid"><div className="flex justify-between gap-5"><div><h3 className="text-[12px] font-semibold text-slate-900">{item.jobTitle}</h3><p className="text-[10.5px] text-slate-600">{item.company}</p></div><span className="text-right text-[9px] text-slate-500">{item.duration}</span></div>{item.bullets?.length ? <ul className="mt-2 list-disc space-y-1 pl-4 text-[10.5px] leading-relaxed text-slate-700">{item.bullets.map((b,j)=><li key={j}>{b}</li>)}</ul>:null}</div>)}</div> : <ul className="list-disc space-y-1 pl-4 text-[10.5px] text-slate-700">{bullets.map((b,i)=><li key={i}>{b}</li>)}</ul>;
    if (key === "skills" && skills.length) content = template.skills === "inline" ? <p className="text-[10.5px] leading-6 text-slate-700">{skills.join("  ·  ")}</p> : template.skills === "columns" ? <div className="grid grid-cols-2 gap-x-5 gap-y-1">{skills.map((s,i)=><div key={i} className="border-b border-slate-100 py-1 text-[10px] text-slate-700">• {s}</div>)}</div> : template.skills === "ranked" ? <div className="grid grid-cols-2 gap-2">{skills.map((s,i)=><div key={i} className="border-l-2 px-2 py-1 text-[10px] font-medium text-slate-700" style={{borderColor:template.accent}}>{String(i+1).padStart(2,"0")} &nbsp; {s}</div>)}</div> : <div className="flex flex-wrap gap-2">{skills.map((s,i)=><span key={i} className="rounded-full border px-2.5 py-1 text-[9.5px] text-slate-700" style={{borderColor:`${template.accent}55`,background:`${template.accent}0A`}}>{s}</span>)}</div>;
    if (key === "projects" && projects.length) content = <div className="space-y-3">{projects.map((p,i)=><div key={i} className="break-inside-avoid"><h3 className="text-[11px] font-semibold text-slate-900">{p.title}</h3><p className="mt-1 text-[10px] leading-relaxed text-slate-700">{p.description}</p></div>)}</div>;
    if (key === "certifications" && certifications.length) content = <ul className="list-disc space-y-1 pl-4 text-[10px] text-slate-700">{certifications.map((c,i)=><li key={i}>{c}</li>)}</ul>;
    if (key === "education" && education.length) content = <div className="space-y-3">{education.map((e,i)=><div key={i} className="flex justify-between gap-4"><div><p className="text-[11px] font-semibold text-slate-900">{e.degree}</p><p className="text-[10px] text-slate-600">{e.college}</p></div><span className="text-[9px] text-slate-500">{e.year}</span></div>)}</div>;
    if (!content) return null;
    const sectionIndex = template.order.indexOf(key) + 1;
    return <section key={key} className="break-inside-avoid" style={{marginTop:density}}>
      <h2 className="mb-3 text-[10px] font-bold uppercase text-slate-800" style={{...sectionStyle,color:template.accent}}>
        {template.section === "numbered" ? `${String(sectionIndex).padStart(2,"0")}  /  ` : ""}{heading}
      </h2>{content}
    </section>;
  };

  const headerStyle: React.CSSProperties = template.header === "band"
    ? {background:template.accent,color:"#fff",padding:"23px 26px",margin:"-48px -52px 24px"}
    : template.header === "split"
      ? {display:"grid",gridTemplateColumns:"1fr auto",alignItems:"end",gap:18,borderBottom:`4px solid ${template.accent}`,paddingBottom:20}
      : template.header === "executive"
        ? {borderBottom:`3px double ${template.accent}`,paddingBottom:22}
        : template.header === "center"
          ? {textAlign:"center",borderBottom:`1px solid ${template.accent}66`,paddingBottom:22}
          : {borderLeft:`5px solid ${template.accent}`,paddingLeft:16,borderBottom:"1px solid #CBD5E1",paddingBottom:18};
  const headerTextColor = template.header === "band" ? "#FFFFFF" : template.accent;
  const contactColor = template.header === "band" ? "#E2E8F0" : "#64748B";

  return <div className="mt-5 overflow-x-auto rounded-2xl border border-[#D7E3F0] bg-slate-100 p-3 sm:p-5">
    {onTemplateChange && <div className="mb-4 flex flex-wrap items-center gap-3">
      <label htmlFor="resume-template" className="text-sm font-semibold text-slate-700">Resume design</label>
      <select id="resume-template" value={templateId} onChange={e=>onTemplateChange(e.target.value as ResumeTemplateId)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
        {RESUME_TEMPLATES.map(item=><option key={item.id} value={item.id}>{item.stage} — {item.name}</option>)}
      </select>
      <span className="text-xs text-slate-500">{template.description}</span>
    </div>}
    <article id="resume-preview" data-template={template.id} className="resume-preview mx-auto min-h-[1120px] w-[794px] bg-white text-slate-900 shadow-xl"
      style={{padding:template.density==="airy"?"58px 62px":template.density==="compact"?"42px 48px":"50px 56px",borderTop:template.header==="band"?`8px solid ${template.accent}`:"none"}}>
      <header style={headerStyle} className={template.header==="center"?"text-center":""}>
        <h1 className="font-bold uppercase leading-tight" style={{fontSize:template.header==="executive"?"32px":"29px",letterSpacing:template.header==="center"?"0.1em":"0.035em",color:headerTextColor}}>{name}</h1>
        <p className="mt-2 text-[13px] font-semibold" style={{color:template.header==="band"?"#F8FAFC": "#475569"}}>{headline}</p>
        {contactItems.length>0 && <p className="mt-3 text-[9.5px] leading-5" style={{color:contactColor}}>{contactItems.join("  •  ")}</p>}
      </header>
      <div className={template.layout==="skills-first"||template.layout==="technical-specialist"||template.layout==="boardroom-executive"?"grid grid-cols-[1fr_0.82fr] gap-7":""}>
        <div>{template.order
          .filter(key => !(["skills-first","technical-specialist","boardroom-executive"].includes(template.id) && ["skills","education","certifications"].includes(key)))
          .map(key=>renderSection(key))}</div>
        {template.layout==="skills-first"||template.layout==="technical-specialist"||template.layout==="boardroom-executive" ? <aside className="border-l pl-5" style={{borderColor:`${template.accent}55`}}>
          {renderSection("skills")}
          {renderSection("education")}
          {renderSection("certifications")}
        </aside>:null}
      </div>
    </article>
  </div>;
}
