import { Activity, AlertTriangle, ClipboardCheck, ShieldCheck } from "lucide-react";
const modules = [
  { title: "Hazard management", detail: "Capture observations and route risk items for review.", icon: AlertTriangle },
  { title: "Safety inspections", detail: "Standardize site inspections and track corrective actions.", icon: ClipboardCheck },
  { title: "Compliance oversight", detail: "Build an auditable view of operational safety controls.", icon: ShieldCheck },
];
export default function App() {
  return <main className="shell">
    <header className="topbar"><a className="brand" href="/"><span className="brand-mark">S</span> SiteSure</a><span className="environment"><span /> FOUNDATION PREVIEW</span></header>
    <section className="hero"><div className="eyebrow"><Activity size={15} /> WORKPLACE SAFETY OPERATIONS</div><h1>Safer operations.<br /><span>Clearer accountability.</span></h1><p className="intro">A connected workspace for safety teams to identify hazards, coordinate controls, and keep every action accountable across operational sites.</p><div className="hero-actions"><span className="status-dot" /> Platform foundation initialized</div></section>
    <section className="module-grid" aria-label="Platform modules">{modules.map(({ title, detail, icon: Icon }, index) => <article className="module-card" key={title}><div className="module-icon"><Icon size={20} /></div><span className="module-number">0{index + 1}</span><h2>{title}</h2><p>{detail}</p></article>)}</section>
    <footer><span>SiteSure</span><span>Enterprise safety platform · Foundation milestone</span></footer>
  </main>;
}
