import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Activity, AlertTriangle, ClipboardCheck, ShieldCheck, LogOut, Users, Building2, ArrowUpRight, LockKeyhole, Plus } from "lucide-react";
import HazardCenter from "./modules/HazardCenter.js";
import PermitCenter from "./modules/PermitCenter.js";
import ContractorCenter from "./modules/ContractorCenter.js";
import InspectionCenter from "./modules/InspectionCenter.js";

type Organization = { id: string; name: string; slug: string; role: string };
type User = { id: string; fullName: string; email: string };
type Member = { id: string; role: string; user: { id: string; fullName: string; email: string } | null };
type SessionData = { accessToken: string; user: User; organizations: Organization[] };

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeOrg, setActiveOrg] = useState<Organization | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("worker");

  const refreshSession = useCallback(async () => {
    const response = await fetch("/api/auth/refresh", { method: "POST", credentials: "include" });
    if (!response.ok) throw new Error("No active session");
    const data = await response.json() as { accessToken: string };
    const meResponse = await fetch("/api/auth/me", { headers: { Authorization: `Bearer ${data.accessToken}` }, credentials: "include" });
    if (!meResponse.ok) throw new Error("Session could not be restored");
    const me = await meResponse.json() as { user: User; organizations: Organization[] };
    setToken(data.accessToken); setUser(me.user); setOrganizations(me.organizations); setActiveOrg(me.organizations[0] ?? null);
  }, []);

  const loadMembers = useCallback(async (organization: Organization, accessToken: string) => {
    const response = await fetch(`/api/organizations/${organization.id}/members`, { headers: { Authorization: `Bearer ${accessToken}` }, credentials: "include" });
    if (response.ok) { const data = await response.json() as { members: Member[] }; setMembers(data.members); }
    else setMembers([]);
  }, []);

  useEffect(() => { refreshSession().catch(() => undefined).finally(() => setLoading(false)); }, [refreshSession]);
  useEffect(() => { if (token && activeOrg) void loadMembers(activeOrg, token); }, [token, activeOrg, loadMembers]);

  async function submitAuth(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setSuccess("");
    try {
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const body = mode === "register" ? { fullName, email, password, organizationName } : { email, password };
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "include" });
      const data = await response.json() as SessionData & { error?: { message?: string; code?: string } };
      if (!response.ok) throw new Error(data.error?.message ?? data.error?.code ?? "Authentication failed");
      setToken(data.accessToken); setUser(data.user); setOrganizations(data.organizations); setActiveOrg(data.organizations[0] ?? null);
      setPassword(""); setSuccess(mode === "register" ? "Your organization workspace is ready." : "Welcome back.");
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setBusy(false); }
  }

  async function logout() {
    if (token) await fetch("/api/auth/logout", { method: "POST", headers: { Authorization: `Bearer ${token}` }, credentials: "include" }).catch(() => undefined);
    setToken(null); setUser(null); setOrganizations([]); setActiveOrg(null); setMembers([]);
  }

  async function inviteMember(event: FormEvent) {
    event.preventDefault(); if (!token || !activeOrg) return; setBusy(true); setError(""); setSuccess("");
    try {
      const response = await fetch(`/api/organizations/${activeOrg.id}/members`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, credentials: "include", body: JSON.stringify({ email: inviteEmail, role: inviteRole }) });
      const data = await response.json() as { error?: { message?: string; code?: string } };
      if (!response.ok) throw new Error(data.error?.message ?? data.error?.code ?? "Could not add member");
      setInviteEmail(""); setSuccess("Organization member added."); await loadMembers(activeOrg, token);
    } catch (err) { setError(err instanceof Error ? err.message : "Could not add member."); }
    finally { setBusy(false); }
  }

  if (loading) return <main className="auth-shell"><div className="loading-card">Restoring your secure workspace…</div></main>;
  if (!user || !token) return <main className="auth-shell">
    <div className="auth-brand"><span className="brand-mark">S</span><span>SiteSure</span></div>
    <section className="auth-card">
      <div className="eyebrow"><LockKeyhole size={14} /> SECURE WORKSPACE ACCESS</div>
      <h1>{mode === "register" ? "Create your workspace." : "Welcome back."}</h1>
      <p className="auth-intro">A single secure workspace for safety operations, teams, and compliance accountability.</p>
      <form onSubmit={submitAuth} className="auth-form">
        {mode === "register" && <><label>Full name<input required minLength={2} maxLength={120} value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your full name" /></label><label>Organization name<input required minLength={2} maxLength={140} value={organizationName} onChange={e => setOrganizationName(e.target.value)} placeholder="Acme Manufacturing" /></label></>}
        <label>Work email<input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" /></label>
        <label>Password<input required type="password" minLength={mode === "register" ? 12 : 1} value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === "register" ? "At least 12 characters" : "Your password"} /></label>
        {error && <p className="feedback error">{error}</p>}{success && <p className="feedback success">{success}</p>}
        <button className="primary-button" disabled={busy}>{busy ? "Please wait…" : mode === "register" ? "Create secure workspace" : "Sign in"} <ArrowUpRight size={16} /></button>
      </form>
      <button className="text-button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>{mode === "login" ? "New to SiteSure? Create an organization" : "Already registered? Sign in"}</button>
    </section>
    <p className="auth-foot">Protected sessions · Organization-scoped access · Auditable activity</p>
  </main>;

  const canInvite = ["owner", "admin"].includes(activeOrg?.role ?? "");
  return <main className="shell">
    <header className="topbar"><a className="brand" href="/"><span className="brand-mark">S</span> SiteSure</a><div className="top-actions"><span className="user-chip">{user.fullName}</span><button className="icon-button" onClick={logout} title="Sign out"><LogOut size={17} /></button></div></header>
    <section className="hero"><div className="eyebrow"><Activity size={15} /> WORKPLACE SAFETY OPERATIONS</div><h1>Safer operations.<br /><span>Clearer accountability.</span></h1><p className="intro">Your secure organization workspace is active. Manage access and coordinate safety responsibilities across your operational sites.</p><div className="hero-actions"><span className="status-dot" /> Authenticated as {activeOrg?.role?.replace("_", " ") ?? "member"}</div></section>
    <section className="workspace-grid">
      <article className="workspace-card org-card"><div className="card-heading"><Building2 size={18} /> Organization workspace</div><label className="select-label">Active organization<select value={activeOrg?.id ?? ""} onChange={e => setActiveOrg(organizations.find(o => o.id === e.target.value) ?? null)}>{organizations.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label><div className="org-meta"><span>Workspace slug</span><strong>{activeOrg?.slug ?? "—"}</strong></div><div className="org-meta"><span>Your role</span><strong className="role-pill">{activeOrg?.role?.replace("_", " ") ?? "member"}</strong></div></article>
      <article className="workspace-card"><div className="card-heading"><Users size={18} /> Team membership <span className="count-pill">{members.length}</span></div><div className="member-list">{members.map(member => <div className="member-row" key={member.id}><div className="avatar">{member.user?.fullName?.slice(0, 1).toUpperCase() ?? "?"}</div><div className="member-info"><strong>{member.user?.fullName ?? "Unknown user"}</strong><span>{member.user?.email}</span></div><span className="role-pill">{member.role.replace("_", " ")}</span></div>)}{members.length === 0 && <p className="muted">No member records are available for this workspace.</p>}</div></article>
    </section>
    {canInvite && <section className="workspace-card invite-card"><div className="card-heading"><Plus size={18} /> Add an existing SiteSure user</div><form className="invite-form" onSubmit={inviteMember}><input type="email" required value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="colleague@company.com" /><select value={inviteRole} onChange={e => setInviteRole(e.target.value)}><option value="admin">Admin</option><option value="safety_manager">Safety manager</option><option value="supervisor">Supervisor</option><option value="worker">Worker</option><option value="contractor">Contractor</option></select><button className="primary-button" disabled={busy}>Add member</button></form><p className="muted">Membership changes are tenant-scoped and recorded in the audit trail.</p></section>}
    {error && <p className="feedback error">{error}</p>}{success && <p className="feedback success">{success}</p>}
    {activeOrg && token && <HazardCenter organizationId={activeOrg.id} token={token} role={activeOrg.role} />}
    {activeOrg && token && <PermitCenter organizationId={activeOrg.id} token={token} role={activeOrg.role} />}
    {activeOrg && token && <ContractorCenter organizationId={activeOrg.id} token={token} role={activeOrg.role} />}
    {activeOrg && token && <InspectionCenter organizationId={activeOrg.id} token={token} role={activeOrg.role} />}
    <section className="module-grid" aria-label="Platform modules"><article className="module-card"><div className="module-icon"><AlertTriangle size={20} /></div><span className="module-number">01</span><h2>Hazard management</h2><p>Capture observations and route risk items for review.</p></article><article className="module-card"><div className="module-icon"><ClipboardCheck size={20} /></div><span className="module-number">02</span><h2>Safety inspections</h2><p>Standardize site inspections and track corrective actions.</p></article><article className="module-card"><div className="module-icon"><ShieldCheck size={20} /></div><span className="module-number">03</span><h2>Compliance oversight</h2><p>Build an auditable view of operational safety controls.</p></article></section>
    <footer><span>SiteSure</span><span>Enterprise safety platform · Identity & tenancy milestone</span></footer>
  </main>;
}
