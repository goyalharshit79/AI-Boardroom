import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Activity, ArrowRight, BarChart3, BookOpen, Bot, Building2, Check, ChevronDown,
  CircleAlert, Clock3, ExternalLink, FileSearch, Gavel, Globe2,
  MessageSquareQuote, RefreshCw, Scale, Search, ShieldCheck, Sparkles,
  Users, X,
} from "lucide-react";
import {
  approveResearch, createSimulation, eventUrl, getSimulation,
  resolveCompany, saveDecision,
} from "./api";
import type {
  Analysis, Assessment, CompanyIdentity, Simulation, Template,
} from "./types";

function Markdown({ text }: { text: string }) {
  return <div className="markdown"><ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown></div>;
}

const AGENT_META: Record<string, { short: string; color: string }> = {
  finance: { short: "Finance", color: "#7ee787" },
  customer: { short: "Customer", color: "#79c0ff" },
  competitor: { short: "Market", color: "#d2a8ff" },
  operations: { short: "Operations", color: "#ffa657" },
  risk: { short: "Risk", color: "#ff7b72" },
};

const TEMPLATE_META: Record<Template, { label: string; prompt: string }> = {
  pricing: { label: "Pricing decision", prompt: "Should NVIDIA increase the price of its enterprise AI software by 10%?" },
  market_expansion: { label: "Market expansion", prompt: "Should NVIDIA expand its enterprise AI operations in India?" },
  product_launch: { label: "Product launch", prompt: "Should NVIDIA launch a new managed AI agent platform for mid-market companies?" },
};

const formatMetric = (key: string, value: number | string | null) => {
  if (value === null) return "Not available";
  if (typeof value !== "number") return value;
  if (key.includes("revenue") || key.includes("cost") || key.includes("investment") || key.includes("profit") || key.includes("net")) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact" }).format(value);
  }
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
};

function ScorePill({ value }: { value: number }) {
  return <span className={`score-pill ${value > .4 ? "positive" : value < -.4 ? "negative" : "neutral"}`}>
    {value > 0 ? "+" : ""}{value.toFixed(1)}
  </span>;
}

function Timeline({ simulation }: { simulation: Simulation }) {
  const stages = [
    ["research", "Web research"], ["research_review", "Evidence review"],
    ["analysis", "Expert analysis"], ["debate", "Debate"],
    ["strategy", "Synthesis"], ["complete", "Decision ready"],
  ];
  const appeared = new Set(simulation.events.map(event => event.stage));
  const active = simulation.events.at(-1)?.stage;
  return <section className="timeline card">
    <div className="section-heading">
      <div><span className="eyebrow">Live workflow</span><h2>Boardroom session</h2></div>
      <div className={`status-badge status-${simulation.status}`}>
        {simulation.status === "complete" ? <Check size={14}/> : <Activity size={14}/>}
        {simulation.status.replaceAll("_", " ")}
      </div>
    </div>
    <div className="stage-rail six">
      {stages.map(([key, label], index) => <div className={`stage ${appeared.has(key) ? "done" : ""} ${active === key ? "current" : ""}`} key={key}>
        <div className="stage-dot">{appeared.has(key) && active !== key ? <Check size={14}/> : index + 1}</div><span>{label}</span>
      </div>)}
    </div>
    <div className="event-log">{simulation.events.slice(-6).reverse().map(event =>
      <div className="event-row" key={event.sequence}>
        <span className="event-time">{new Date(event.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>
        <span>{event.message}</span>
      </div>)}
    </div>
  </section>;
}

function ResearchReview({ simulation, onApproved }: { simulation: Simulation; onApproved: (value: Simulation) => void }) {
  const research = simulation.research!;
  const [selected, setSelected] = useState<string[]>(research.sources.filter(s => s.selected).map(s => s.id));
  const [values, setValues] = useState<Record<string, string>>({});
  const [qualitative, setQualitative] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);
  const sourceCounts = research.sources.reduce<Record<string, number>>((counts, source) => {
    counts[source.source_type] = (counts[source.source_type] || 0) + 1;
    return counts;
  }, {});
  const sourceBrief = (sourceId: string) => {
    const source = research.sources.find(item => item.id === sourceId)!;
    const claims = research.claims.filter(claim => claim.source_ids.includes(sourceId));
    const usefulClaim = claims.find(claim => claim.text.trim().toLowerCase() !== source.title.trim().toLowerCase());
    const clean = (value: string) => value
      .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
      .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
      .replace(/https?:\/\/\S+/g, " ")
      .replace(/[`*_>|~#]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const description = clean(source.description || "");
    const extract = clean(source.excerpt || "");
    return {
      headline: source.headline || usefulClaim?.text || (description.length >= 35 ? description : source.title),
      summary: source.summary || claims.filter(claim => claim !== usefulClaim).slice(0, 2).map(claim => claim.text).join(" ") || description || extract,
    };
  };
  const submit = async () => {
    setBusy(true); setError("");
    const assumptions = research.missing_inputs.filter(item => values[item.id]?.trim()).map(item => ({
      input_id: item.id, label: item.label, value: Number(values[item.id]) || values[item.id], unit: item.unit,
    }));
    try {
      onApproved(await approveResearch(simulation.id, selected, assumptions, qualitative));
    } catch (err) { setError(err instanceof Error ? err.message : "Approval failed."); }
    finally { setBusy(false); }
  };
  return <section className="card research-review">
    <div className="section-heading">
      <div><span className="eyebrow">Checkpoint two</span><h2>Approve the research snapshot</h2></div>
      <span className="source-count"><FileSearch size={15}/>{selected.length} of {research.sources.length} selected</span>
    </div>
    <div className="research-briefing">
      <div className="briefing-icon"><BookOpen size={22}/></div>
      <div>
        <span className="eyebrow">Evidence briefing</span>
        <h3>{research.sources.length} sources collected for this decision</h3>
        <p>Scan the headlines first, open supporting detail only where needed, and deselect evidence you do not trust.</p>
      </div>
      <div className="briefing-stats">
        {Object.entries(sourceCounts).map(([type, count]) => <span key={type}><b>{count}</b>{type}</span>)}
      </div>
    </div>
    {research.conflicts.length > 0 && <div className="conflict-box"><CircleAlert size={18}/><div><strong>Conflicting evidence found</strong>{research.conflicts.map(item => <p key={item}>{item}</p>)}</div></div>}
    <div className="source-list">
      {research.sources.map(source => {
        const brief = sourceBrief(source.id);
        const isExpanded = expanded.includes(source.id);
        const isSelected = selected.includes(source.id);
        return <article className={`source-card ${isSelected ? "selected" : ""}`} key={source.id}>
          <div className="source-card-top">
            <label className="source-select">
              <input type="checkbox" checked={isSelected} onChange={() => setSelected(current => current.includes(source.id) ? current.filter(id => id !== source.id) : [...current, source.id])}/>
              <span>{isSelected ? "Included" : "Excluded"}</span>
            </label>
            <span className={`source-type ${source.source_type}`}>{source.source_type}</span>
            <span className="quality-indicator"><i style={{ width: `${Math.round(source.quality * 100)}%` }}/>{Math.round(source.quality * 100)}%</span>
          </div>
          <div className="source-card-body">
            <h3>{brief.headline}</h3>
            <p>{brief.summary || "No concise summary was available for this source."}</p>
          </div>
          {isExpanded && <div className="source-detail">
            <span>Supporting extract</span>
            <p>{source.excerpt || source.description || "No additional extract available."}</p>
          </div>}
          <div className="source-card-footer">
            <div className="source-origin">
              <strong>{source.title}</strong>
              <span>{source.domain}{source.published_at ? ` - ${source.published_at}` : ""}</span>
            </div>
            <div className="source-actions">
              <button type="button" onClick={() => setExpanded(current => current.includes(source.id) ? current.filter(id => id !== source.id) : [...current, source.id])}>
                <ChevronDown className={isExpanded ? "rotate" : ""} size={15}/>{isExpanded ? "Hide extract" : "View extract"}
              </button>
              <a href={source.url} target="_blank" rel="noreferrer">Open source<ExternalLink size={14}/></a>
            </div>
          </div>
        </article>;
      })}
    </div>
    {research.missing_inputs.length > 0 && <div className="assumption-panel">
      <div><span className="eyebrow">Private inputs not found on the web</span><h3>Add assumptions for quantified scenarios</h3></div>
      <div className="assumption-grid">{research.missing_inputs.map(item => <label key={item.id}>
        <span>{item.label}</span><small>{item.description}</small>
        <div><input value={values[item.id] || ""} onChange={event => setValues({ ...values, [item.id]: event.target.value })} placeholder="Optional value"/><b>{item.unit}</b></div>
      </label>)}</div>
      <label className="qualitative-toggle"><input type="checkbox" checked={qualitative} onChange={event => setQualitative(event.target.checked)}/>
        Continue qualitatively if inputs remain missing. The recommendation will be conditional and show no invented projections.
      </label>
    </div>}
    {error && <div className="error-banner"><CircleAlert size={17}/>{error}</div>}
    <div className="approval-footer">
      <span><ShieldCheck size={16}/> Web content is treated as untrusted data.</span>
      <button className="button primary" disabled={busy || selected.length === 0} onClick={submit}>
        {busy ? <RefreshCw className="spin" size={17}/> : <ArrowRight size={17}/>} Freeze evidence and convene board
      </button>
    </div>
  </section>;
}

function EvidenceTags({ ids, simulation }: { ids: string[]; simulation: Simulation }) {
  const claims = simulation.research?.claims || [];
  return <div className="evidence-tags">{ids.map(id => {
    const claim = claims.find(c => c.id === id);
    const source = simulation.research?.sources.find(item => item.id === claim?.source_ids[0]);
    return source
      ? <a href={source.url} target="_blank" rel="noreferrer" title={`${claim?.text}\n${source.title}`} key={id}>{id}</a>
      : <span title={claim?.text} key={id}>{id}</span>;
  })}</div>;
}

function ExpertCard({ analysis, simulation }: { analysis: Analysis; simulation: Simulation }) {
  const [expanded, setExpanded] = useState(false);
  const best = [...analysis.assessments].sort((a, b) => b.impact_score - a.impact_score)[0];
  const option = simulation.options.find(item => item.id === best.option_id);
  const meta = AGENT_META[analysis.agent];
  return <article className="expert-card" style={{ "--agent-color": meta.color } as React.CSSProperties}>
    <button className="expert-head" onClick={() => setExpanded(!expanded)}>
      <div className="agent-mark">{meta.short[0]}</div>
      <div className="expert-title"><strong>{analysis.title}</strong><span>{analysis.provider === "nvidia-nim" ? "NVIDIA NIM" : "Resilient analysis"} - {analysis.latency_ms}ms</span></div>
      <div className="ten-view"><small>Prefers {option?.label}</small><ScorePill value={best.impact_score}/></div>
      <ChevronDown className={expanded ? "rotate" : ""} size={18}/>
    </button>
    <div className="expert-summary"><Markdown text={analysis.summary}/></div>
    <EvidenceTags ids={best.evidence_ids} simulation={simulation}/>
    {expanded && <div className="assessment-table">{analysis.assessments.map(assessment =>
      <AssessmentRow key={assessment.option_id} assessment={assessment} simulation={simulation}/>)}</div>}
  </article>;
}

function AssessmentRow({ assessment, simulation }: { assessment: Assessment; simulation: Simulation }) {
  const option = simulation.options.find(item => item.id === assessment.option_id);
  return <div className="assessment-block">
    <div className="assessment-row generic">
      <strong>{option?.label}</strong><ScorePill value={assessment.impact_score}/>
      <span>{Math.round(assessment.confidence * 100)}% confidence</span>
      <span>{Object.entries(assessment.metrics).slice(0, 2).map(([key, value]) => `${key.replaceAll("_", " ")}: ${formatMetric(key, value)}`).join(" - ") || "Qualitative assessment"}</span>
    </div>
    {assessment.rationale && <div className="assessment-rationale"><Markdown text={assessment.rationale}/></div>}
  </div>;
}

function Debate({ simulation }: { simulation: Simulation }) {
  if (!simulation.challenges.length) return null;
  return <section className="card debate-section">
    <div className="section-heading"><div><span className="eyebrow">Adversarial reasoning</span><h2>The council challenged its own assumptions</h2></div><MessageSquareQuote size={24}/></div>
    <div className="debate-grid">{simulation.challenges.map(challenge => {
      const rebuttal = simulation.rebuttals.find(item => item.challenge_id === challenge.id);
      return <article className="challenge-card" key={challenge.id}>
        <div className="challenge-top"><span className="topic">{challenge.topic}</span><span className="option-tag">{simulation.options.find(o => o.id === challenge.option_id)?.label}</span></div>
        <div className="argument"><span className="speaker">{AGENT_META[challenge.target].short} position</span><Markdown text={challenge.claim}/></div>
        <div className="argument counter"><span className="speaker">{AGENT_META[challenge.challenger].short} challenge</span><Markdown text={challenge.counterclaim}/></div>
        {rebuttal && <div className="concession"><Scale size={18}/><div><strong>{rebuttal.position.toUpperCase()}</strong><Markdown text={rebuttal.concession || rebuttal.response}/></div></div>}
        <EvidenceTags ids={challenge.evidence_ids} simulation={simulation}/>
      </article>;
    })}</div>
  </section>;
}

function Scorecard({ simulation }: { simulation: Simulation }) {
  const recommendation = simulation.recommendation!;
  return <section className="card recommendation-card">
    <div className="recommendation-hero">
      <div className="gavel"><Gavel size={28}/></div>
      <div><span className="eyebrow">Strategy recommendation</span><h2>{recommendation.recommended_option_label}</h2><Markdown text={recommendation.rationale}/></div>
      <span className={`strength ${recommendation.strength}`}>{recommendation.strength}</span>
    </div>
    {recommendation.qualitative && <div className="qualitative-banner"><CircleAlert size={17}/> Qualitative result: public data was insufficient for defensible financial projections.</div>}
    <div className="comparison">{recommendation.scorecard.map(score => {
      const recommended = score.option_id === recommendation.recommended_option_id;
      return <article className={`option-card ${recommended ? "recommended" : ""}`} key={score.option_id}>
        {recommended && <span className="recommended-label"><Sparkles size={13}/> Recommended</span>}
        <div className="option-name">{score.label}</div>
        <div className={`total-score ${score.total >= 0 ? "up" : "down"}`}>{score.total > 0 ? "+" : ""}{score.total.toFixed(1)}<small>weighted score</small></div>
        {Object.keys(score.metrics).length > 0 && <dl>{Object.entries(score.metrics).slice(0, 3).map(([key, value]) =>
          <div key={key}><dt>{key.replaceAll("_", " ")}</dt><dd>{formatMetric(key, value)}</dd></div>)}</dl>}
        <div className="contribution-bars">{Object.entries(score.contributions).map(([agent, value]) =>
          <div className="bar-row" key={agent}><span>{AGENT_META[agent].short}</span><div className="bar-track"><i className={value >= 0 ? "bar-positive" : "bar-negative"} style={{ width: `${Math.min(Math.abs(value) * 4, 100)}%` }}/></div><b>{value > 0 ? "+" : ""}{value.toFixed(1)}</b></div>)}</div>
      </article>;
    })}</div>
    <div className="recommendation-details">
      <div><h3><ShieldCheck size={18}/> Required safeguards</h3><ul>{recommendation.mitigations.map(item => <li key={item}>{item}</li>)}</ul></div>
      <div><h3><CircleAlert size={18}/> What could change the answer</h3><ul>{recommendation.change_conditions.map(item => <li key={item}>{item}</li>)}</ul></div>
    </div>
  </section>;
}

function DecisionPanel({ simulation, onSaved }: { simulation: Simulation; onSaved: (value: Simulation) => void }) {
  const [note, setNote] = useState(simulation.decision?.note || "");
  const [busy, setBusy] = useState(false);
  const decide = async (action: "accepted" | "rejected" | "conditional") => {
    setBusy(true); try { onSaved(await saveDecision(simulation.id, action, note)); } finally { setBusy(false); }
  };
  if (simulation.decision) return <section className="decision-saved card"><div className="decision-icon"><Check size={24}/></div><div><span className="eyebrow">Executive decision recorded</span><h2>{simulation.decision.action}</h2><p>{simulation.decision.note}</p></div></section>;
  return <section className="decision-panel card">
    <div><span className="eyebrow">Human accountability</span><h2>Make the executive decision</h2><p>The board advises. It does not execute business actions.</p></div>
    <textarea placeholder="Add conditions, rationale, or pilot scope..." value={note} onChange={event => setNote(event.target.value)}/>
    <div className="decision-actions">
      <button disabled={busy} className="button reject" onClick={() => decide("rejected")}><X size={17}/> Reject</button>
      <button disabled={busy} className="button conditional" onClick={() => decide("conditional")}><CircleAlert size={17}/> Accept with conditions</button>
      <button disabled={busy} className="button primary" onClick={() => decide("accepted")}><Check size={17}/> Accept recommendation</button>
    </div>
  </section>;
}

export default function App() {
  const [companyQuery, setCompanyQuery] = useState("NVIDIA");
  const [template, setTemplate] = useState<Template>("pricing");
  const [question, setQuestion] = useState(TEMPLATE_META.pricing.prompt);
  const [inputs, setInputs] = useState<Record<string, string>>({ product: "Enterprise AI software", proposed_change_pct: "10" });
  const [candidates, setCandidates] = useState<CompanyIdentity[]>([]);
  const [company, setCompany] = useState<CompanyIdentity | null>(null);
  const [simulation, setSimulation] = useState<Simulation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const terminal = simulation && ["awaiting_research_approval", "complete", "partial", "failed"].includes(simulation.status);
  useEffect(() => {
    if (!simulation || terminal) return;
    const source = new EventSource(eventUrl(simulation.id));
    const refresh = async () => setSimulation(await getSimulation(simulation.id));
    source.addEventListener("timeline", refresh);
    source.addEventListener("done", async () => { await refresh(); source.close(); });
    source.onerror = () => source.close();
    return () => source.close();
  }, [simulation?.id, simulation?.status, terminal]);

  const changeTemplate = (value: Template) => {
    setTemplate(value); setQuestion(TEMPLATE_META[value].prompt);
    setInputs(value === "pricing"
      ? { product: "Enterprise AI software", proposed_change_pct: "10" }
      : value === "market_expansion" ? { target_market: "India" }
      : { product: "Managed AI agent platform", launch_scope: "Mid-market companies" });
    setCompany(null); setCandidates([]); setSimulation(null);
  };

  const resolve = async () => {
    setBusy(true); setError(""); setCompany(null);
    try { setCandidates((await resolveCompany(companyQuery)).candidates); }
    catch (err) { setError(err instanceof Error ? err.message : "Company resolution failed."); }
    finally { setBusy(false); }
  };
  const start = async () => {
    if (!company) return;
    setBusy(true); setError("");
    try {
      const created = await createSimulation({
        company, template, question,
        inputs: Object.fromEntries(Object.entries(inputs).map(([key, value]) => [key, Number(value) || value])),
      });
      setSimulation(await getSimulation(created.id));
    } catch (err) { setError(err instanceof Error ? err.message : "Research could not start."); }
    finally { setBusy(false); }
  };
  const analyses = useMemo(() => simulation?.analyses || [], [simulation?.analyses]);

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark"><Bot size={21}/></span><div><strong>AI Boardroom</strong><small>Web-Researched Decision Simulator</small></div></a>
      <div className="nvidia-chip"><span/> NVIDIA NIM + Firecrawl</div>
    </header>
    <main>
      <section className="hero compact">
        <div className="hero-copy"><span className="hero-kicker"><Globe2 size={15}/> Research first. Debate second.</span><h1>Ask about a real company.<br/><em>Challenge the decision.</em></h1><p>Public evidence becomes a frozen research snapshot. Five AI executives then debate the tradeoffs without changing the facts underneath them.</p></div>
        <div className="hero-orbit" aria-hidden="true"><div className="orbit-center"><Gavel size={25}/><span>Strategy</span></div>{Object.entries(AGENT_META).map(([key, meta], index) => <span className={`orbit-node node-${index + 1}`} style={{ "--node-color": meta.color } as React.CSSProperties} key={key}>{meta.short[0]}</span>)}</div>
      </section>

      {!simulation && <section className="intake card">
        <div className="template-tabs">{(Object.keys(TEMPLATE_META) as Template[]).map(value => <button className={template === value ? "active" : ""} onClick={() => changeTemplate(value)} key={value}>{TEMPLATE_META[value].label}</button>)}</div>
        <div className="intake-grid">
          <label className="field company-field"><span>Public company</span><div><Building2 size={18}/><input value={companyQuery} onChange={event => setCompanyQuery(event.target.value)} placeholder="Company name or ticker"/><button onClick={resolve} disabled={busy || companyQuery.length < 2}>{busy ? <RefreshCw className="spin" size={16}/> : <Search size={16}/>} Resolve</button></div></label>
          {template === "pricing" && <>
            <label className="field"><span>Product or service</span><input value={inputs.product || ""} onChange={event => setInputs({ ...inputs, product: event.target.value })}/></label>
            <label className="field"><span>Proposed increase</span><div className="unit-input"><input type="number" value={inputs.proposed_change_pct || ""} onChange={event => setInputs({ ...inputs, proposed_change_pct: event.target.value })}/><b>%</b></div></label>
          </>}
          {template === "market_expansion" && <label className="field wide"><span>Target country or market</span><input value={inputs.target_market || ""} onChange={event => setInputs({ ...inputs, target_market: event.target.value })}/></label>}
          {template === "product_launch" && <>
            <label className="field"><span>Product</span><input value={inputs.product || ""} onChange={event => setInputs({ ...inputs, product: event.target.value })}/></label>
            <label className="field"><span>Launch scope</span><input value={inputs.launch_scope || ""} onChange={event => setInputs({ ...inputs, launch_scope: event.target.value })}/></label>
          </>}
          <label className="field wide"><span>Strategic question</span><textarea value={question} onChange={event => setQuestion(event.target.value)}/></label>
        </div>
        {candidates.length > 0 && <div className="identity-panel">
          <span className="eyebrow">Checkpoint one - confirm the research target</span>
          <div className="candidate-list">{candidates.map(candidate => <button className={`candidate-card ${company?.legal_name === candidate.legal_name ? "selected" : ""}`} onClick={() => setCompany(candidate)} key={`${candidate.legal_name}-${candidate.ticker}`}>
            <div className="company-logo">{candidate.legal_name[0]}</div><div><strong>{candidate.legal_name}</strong><span>{[candidate.ticker, candidate.exchange, candidate.geography].filter(Boolean).join(" - ") || "Public web identity"}</span><small>{candidate.official_website}</small></div>{company?.legal_name === candidate.legal_name && <Check size={18}/>}
          </button>)}</div>
        </div>}
        {error && <div className="error-banner"><CircleAlert size={18}/>{error}</div>}
        <div className="intake-footer"><span><ShieldCheck size={16}/> Official-first research with source citations.</span><button className="button primary launch" disabled={!company || busy || question.length < 5} onClick={start}><ArrowRight size={18}/> Start web research</button></div>
      </section>}

      {simulation && <div className="results">
        <section className="company-strip card"><div className="company-logo">{simulation.company.legal_name[0]}</div><div><span className="eyebrow">{TEMPLATE_META[simulation.template].label}</span><h2>{simulation.company.legal_name}</h2><p>{simulation.question}</p></div><button onClick={() => { setSimulation(null); setCompany(null); setCandidates([]); }}><RefreshCw size={15}/> New question</button></section>
        <Timeline simulation={simulation}/>
        {simulation.status === "awaiting_research_approval" && simulation.research && <ResearchReview simulation={simulation} onApproved={setSimulation}/>}
        {analyses.length > 0 && <section><div className="section-heading outside"><div><span className="eyebrow">Domain intelligence</span><h2>Expert positions</h2></div><span className="section-note"><FileSearch size={15}/>{simulation.research?.sources.filter(s => s.selected).length} frozen sources</span></div><div className="expert-list">{analyses.map(analysis => <ExpertCard analysis={analysis} simulation={simulation} key={analysis.agent}/>)}</div></section>}
        <Debate simulation={simulation}/>
        {simulation.recommendation && <Scorecard simulation={simulation}/>}
        {simulation.recommendation && <DecisionPanel simulation={simulation} onSaved={setSimulation}/>}
        {simulation.error && <div className="error-banner"><CircleAlert size={18}/>{simulation.error}</div>}
        {simulation.status === "failed" && <div className="failure-actions">
          <button className="button" onClick={() => { setSimulation(null); setCompany(null); setCandidates([]); }}>
            <RefreshCw size={16}/> Start a new research run
          </button>
          <span>The failed run is retained in SQLite for diagnosis; a new run uses the corrected pipeline.</span>
        </div>}
        <div className="footer-meta"><span><Clock3 size={14}/> Auditable research snapshot</span><span><BarChart3 size={14}/> Evidence-weighted scoring</span></div>
      </div>}
    </main>
  </div>;
}
