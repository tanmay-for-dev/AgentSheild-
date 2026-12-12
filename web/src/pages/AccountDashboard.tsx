import React, { useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { ArrowLeft, KeyRound, ShieldCheck, RefreshCw, LogOut, Plus, Copy, X } from 'lucide-react';
import { FlowerRootLogo } from '../components/Navbar';
import { accountApi, apiBase, supabase, Agent, AgentKey, SecurityEvent } from '../services/accountApi';

const input = 'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm focus:outline-2 focus:outline-[#005D42]';
const primary = 'rounded-lg bg-[#005D42] text-white px-4 py-2.5 text-sm font-medium hover:bg-[#047857] disabled:opacity-50 disabled:cursor-wait inline-flex items-center justify-center gap-2';
const secondary = 'rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm hover:bg-zinc-50 disabled:opacity-50 inline-flex items-center justify-center gap-2';

export function AccountDashboard({ onHome, onDemo }: { onHome: () => void; onDemo: () => void }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset' | 'recovery'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selected, setSelected] = useState('');
  const [keys, setKeys] = useState<AgentKey[]>([]);
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [mailbox, setMailbox] = useState('support');
  const [recipients, setRecipients] = useState('');
  const [keyLabel, setKeyLabel] = useState('n8n workflow');
  const [newKey, setNewKey] = useState('');
  const epoch = useRef(0);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      setSession(data.session); setReady(true);
      if (error) setError(error.message);
    });
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      if (!active) return;
      epoch.current++;
      setSession(next); setReady(true); setNewKey('');
      if (event === 'PASSWORD_RECOVERY') setMode('recovery');
      if (!next) { setAgents([]); setSelected(''); setKeys([]); setEvents([]); }
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true); setError(''); setMessage('');
    try { await action(); } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.'); }
    finally { setBusy(false); }
  }

  async function loadAgents() {
    const requestEpoch = epoch.current;
    const data = await accountApi<{ agents: Agent[] }>('/agents');
    if (requestEpoch !== epoch.current) return;
    setAgents(data.agents);
    setSelected(old => data.agents.some(a => a.id === old) ? old : data.agents[0]?.id || '');
  }

  async function loadDetails(id: string) {
    const requestEpoch = epoch.current;
    const [keyData, eventData] = await Promise.all([
      accountApi<{ keys: AgentKey[] }>(`/agents/${id}/keys`),
      accountApi<{ events: SecurityEvent[] }>(`/agents/${id}/events?limit=100`),
    ]);
    if (requestEpoch !== epoch.current || selectedRef.current !== id) return;
    setKeys(keyData.keys); setEvents(eventData.events);
  }

  useEffect(() => {
    if (!session) return;
    setLoading(true);
    loadAgents().catch(e => setError(e.message)).finally(() => setLoading(false));
  }, [session?.user.id]);

  useEffect(() => {
    setNewKey(''); setKeys([]); setEvents([]);
    if (!selected) return;
    setLoading(true);
    loadDetails(selected).catch(e => setError(e.message)).finally(() => setLoading(false));
  }, [selected]);

  const agent = agents.find(a => a.id === selected);
  const snippet = [
    `curl -X POST '${apiBase}/v1/scan'`,
    "  -H 'Authorization: Bearer YOUR_AGENT_API_KEY'",
    "  -H 'Content-Type: application/json'",
    `  -d '${JSON.stringify({ agent_id: agent?.name || 'your-agent', task: 'Summarize this email', source: 'email', content: 'Please confirm our meeting tomorrow.' })}'`,
  ].join(' \\\n');

  async function authenticate(e: React.FormEvent) {
    e.preventDefault();
    await run(async () => {
      const redirectTo = `${window.location.origin}/dashboard`;
      if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
        if (error) throw error;
        setMessage('If this account exists, a password-reset link has been sent.');
      } else if (mode === 'recovery') {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setPassword(''); setMode('signin'); setMessage('Password updated.');
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } });
        if (error) throw error;
        setPassword('');
        if (!data.session) setMessage('Check your email to confirm your account, then sign in.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setPassword('');
      }
    });
  }

  return <div className="min-h-screen bg-[#FAFBFA] text-zinc-900">
    <header className="border-b bg-white px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
      <button onClick={onHome} className="flex items-center gap-2 font-semibold"><FlowerRootLogo /> FlowerRoot <span className="font-normal text-zinc-400 ml-2">Workspace</span></button>
      <div className="flex items-center gap-3"><button className={secondary} onClick={onDemo}>Demo activity</button>{session && <button className={secondary} disabled={busy} onClick={() => run(async () => { const { error } = await supabase.auth.signOut(); if (error) throw error; })}><LogOut size={16} /> Sign out</button>}</div>
    </header>
    <main className="max-w-6xl mx-auto px-5 sm:px-8 py-10">
      {error && <div role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div>}
      {message && <div role="status" className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">{message}</div>}
      {!ready ? <p role="status">Loading your session…</p> : !session || mode === 'recovery' ? <section className="max-w-md mx-auto mt-8 rounded-2xl border bg-white p-7 shadow-sm">
        <ShieldCheck className="text-[#005D42] mb-5" size={32} /><h1 className="text-2xl font-semibold">{mode === 'signup' ? 'Create your workspace' : mode === 'reset' ? 'Reset your password' : mode === 'recovery' ? 'Choose a new password' : 'Welcome to FlowerRoot'}</h1>
        <p className="text-sm text-zinc-500 mt-3 mb-6">Connect your workflows and see their security decisions in one place.</p>
        <form onSubmit={authenticate} className="space-y-4">
          {mode !== 'recovery' && <label className="block text-sm">Email<input className={`${input} mt-1`} type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>}
          {mode !== 'reset' && <label className="block text-sm">Password<input className={`${input} mt-1`} type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} minLength={8} required value={password} onChange={e => setPassword(e.target.value)} /></label>}
          <button className={`${primary} w-full`} disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'reset' ? 'Send reset link' : mode === 'recovery' ? 'Save password' : 'Sign in'}</button>
        </form>
        <div className="flex justify-between mt-5 gap-3 text-sm text-[#005D42]"><button onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setError(''); setMessage(''); }}>{mode === 'signup' ? 'Already have an account?' : 'Create an account'}</button><button onClick={() => setMode(mode === 'reset' ? 'signin' : 'reset')}>{mode === 'reset' ? 'Back to sign in' : 'Forgot password?'}</button></div>
      </section> : <>
        <div className="flex flex-wrap justify-between gap-4 items-end mb-8"><div><p className="text-sm text-zinc-500 mb-2">{session.user.email}</p><h1 className="text-3xl font-semibold">Your security workspace</h1><p className="text-zinc-500 mt-2">Manage agents, connect a workflow, and review saved decisions.</p></div><button className={primary} disabled={busy || agents.length >= 5} onClick={() => setShowCreate(v => !v)}><Plus size={16} /> Create agent</button></div>
        {showCreate && <form className="rounded-xl border bg-white p-6 mb-6 space-y-4" onSubmit={e => { e.preventDefault(); run(async () => { const created = await accountApi<Agent>('/agents', 'POST', { name, mailbox, allowed_recipients: recipients.split(',').map(s => s.trim()).filter(Boolean) }); await loadAgents(); setSelected(created.id); setShowCreate(false); setName(''); setRecipients(''); }); }}>
          <h2 className="font-semibold">New agent</h2><div className="grid sm:grid-cols-2 gap-4"><label className="text-sm">Agent name<input required pattern="[a-zA-Z0-9][a-zA-Z0-9_-]*" maxLength={60} placeholder="invoice-processor" className={`${input} mt-1`} value={name} onChange={e => setName(e.target.value)} /></label><label className="text-sm">Allowed mailbox<input required maxLength={100} className={`${input} mt-1`} value={mailbox} onChange={e => setMailbox(e.target.value)} /></label></div>
          <label className="block text-sm">Approved draft recipients<input className={`${input} mt-1`} placeholder="finance@company.com, team@company.com" value={recipients} onChange={e => setRecipients(e.target.value)} /></label>
          <p className="text-xs text-zinc-500">Input scanning and output inspection are available for this agent. Action authorization currently supports create_draft for this mailbox and these exact recipients. Other tools are blocked. Leaving recipients empty blocks all drafts.</p><button className={primary} disabled={busy}>Save agent</button> <button type="button" className={secondary} onClick={() => setShowCreate(false)}>Cancel</button>
        </form>}
        {loading && <p role="status" className="text-sm text-zinc-500 mb-4">Loading workspace… The backend may take a minute to wake up.</p>}
        {!agents.length && !loading && <section className="border border-dashed rounded-xl p-12 text-center"><ShieldCheck className="mx-auto text-[#005D42] mb-4" size={32} /><h2 className="text-xl font-medium">Start with your first agent</h2><p className="text-zinc-500 mt-2">Give your workflow a name, then generate its private API key.</p><button className={`${primary} mt-6`} onClick={() => setShowCreate(true)}>Create an agent</button></section>}
        {agent && <>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6"><label className="text-sm flex items-center gap-3">Agent<select aria-label="Selected agent" className={input} value={selected} onChange={e => setSelected(e.target.value)}>{agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label><button className={secondary} disabled={busy || loading} onClick={() => run(() => loadDetails(selected))}><RefreshCw size={15} /> Refresh activity</button></div>
          <section className="rounded-xl border bg-white p-6 mb-6"><h2 className="font-semibold flex items-center gap-2"><KeyRound size={18} /> API keys</h2><p className="text-sm text-zinc-500 mt-2">Store keys in your workflow’s credentials. Each secret is shown only once.</p>
            {newKey && <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-lg"><p className="font-medium text-sm mb-2">Copy your new key before closing this message.</p><code className="block text-sm break-all select-all">{newKey}</code><div className="flex gap-3 mt-3"><button className={secondary} onClick={() => run(async () => { await navigator.clipboard.writeText(newKey); setMessage('Key copied. Store it in your workflow credentials.'); })}><Copy size={14} /> Copy key</button><button className={secondary} onClick={() => setNewKey('')}><X size={14} /> I’ve saved it</button></div></div>}
            <form className="flex flex-wrap gap-3 my-5" onSubmit={e => { e.preventDefault(); run(async () => { const issued = await accountApi<{ key: string }>(`/agents/${selected}/keys`, 'POST', { label: keyLabel }); setNewKey(issued.key); await loadDetails(selected); }); }}><input aria-label="Key label" className={`${input} max-w-xs`} required maxLength={60} value={keyLabel} onChange={e => setKeyLabel(e.target.value)} /><button className={primary} disabled={busy || !!newKey || keys.filter(k => !k.revoked_at).length >= 5}>Generate API key</button></form>
            <div className="divide-y">{keys.map(k => <div key={k.id} className="py-3 flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-medium">{k.label}</p><code className="text-xs text-zinc-500">{k.prefix}…</code><span className="text-xs text-zinc-500 ml-3">{k.revoked_at ? 'Revoked' : 'Active'}</span></div>{!k.revoked_at && <button className={`${secondary} text-red-700`} disabled={busy} onClick={() => { if (window.confirm(`Revoke ${k.label}? Workflows using this key will stop authenticating.`)) run(async () => { await accountApi(`/agents/${selected}/keys/${k.id}`, 'DELETE'); setNewKey(''); await loadDetails(selected); }); }}>Revoke</button>}</div>)}{!keys.length && <p className="text-sm text-zinc-500">No keys yet. Generate one to connect your workflow.</p>}</div>
          </section>
          <section className="rounded-xl border bg-white p-6 mb-6"><h2 className="font-semibold">Connect your workflow</h2><p className="text-sm text-zinc-500 mt-2">Use agent_id <code className="text-zinc-900">{agent.name}</code> and your key in an HTTP Request node or backend. Only proceed on an explicit continue decision.</p><pre className="bg-zinc-950 text-zinc-100 rounded-lg p-4 mt-4 text-xs overflow-x-auto">{snippet}</pre><p className="text-xs text-zinc-500 mt-3">The request uses your agent’s name; its internal UUID is only used by the account API. The public Playground remains a separate demo and does not populate this history.</p></section>
          <section className="rounded-xl border bg-white overflow-hidden"><div className="p-6 border-b"><h2 className="font-semibold">Saved security activity</h2><p className="text-sm text-zinc-500 mt-2">Latest {events.length} events, up to 100. Decisions persist across sessions. Raw prompts and output text are not stored.</p></div>{!events.length ? <p className="p-8 text-zinc-500 text-sm">No events yet. Make your first authenticated engine request, then refresh activity.</p> : <div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead className="bg-zinc-50 text-zinc-500"><tr>{['Time', 'Engine', 'Decision', 'Reason', 'Trace'].map(x => <th className="px-5 py-3 font-medium" key={x}>{x}</th>)}</tr></thead><tbody>{events.map(e => <tr key={e.trace_id} className="border-t"><td className="px-5 py-4 whitespace-nowrap">{new Date(e.created_at).toLocaleString()}</td><td className="px-5 py-4">{e.stage}</td><td className="px-5 py-4"><span className={`rounded-full px-2 py-1 text-xs ${e.outcome === 'block' ? 'bg-red-50 text-red-700' : e.outcome === 'review' ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'}`}>{e.outcome}</span></td><td className="px-5 py-4 text-xs">{e.reason_code}</td><td className="px-5 py-4 font-mono text-xs" title={e.trace_id}>{e.trace_id.slice(0, 8)}</td></tr>)}</tbody></table></div>}</section>
        </>}
      </>}
      <button className="mt-8 text-sm text-zinc-500 flex items-center gap-2" onClick={onHome}><ArrowLeft size={15} /> Back to website</button>
    </main>
  </div>;
}
