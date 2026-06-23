export type Template = "pricing" | "market_expansion" | "product_launch";
export type Status =
  | "queued" | "researching" | "awaiting_research_approval"
  | "analyzing" | "debating" | "synthesizing"
  | "complete" | "partial" | "failed";

export interface CompanyIdentity {
  legal_name: string;
  ticker?: string;
  exchange?: string;
  official_website: string;
  investor_relations_url?: string;
  geography?: string;
  confidence: number;
  evidence_url?: string;
}

export interface DecisionOption {
  id: string;
  label: string;
  description: string;
  intensity: number;
}

export interface ResearchSource {
  id: string;
  url: string;
  title: string;
  domain: string;
  source_type: string;
  description: string;
  headline: string;
  summary: string;
  published_at?: string;
  retrieved_at: string;
  excerpt: string;
  content_hash: string;
  quality: number;
  selected: boolean;
}

export interface EvidenceClaim {
  id: string;
  text: string;
  source_ids: string[];
  topic: string;
  status: string;
  confidence: number;
  quality: number;
  value?: number | string;
  unit?: string;
}

export interface MissingInput {
  id: string;
  label: string;
  description: string;
  required_for: string;
  unit?: string;
}

export interface ResearchBundle {
  company: CompanyIdentity;
  template: Template;
  sources: ResearchSource[];
  claims: EvidenceClaim[];
  missing_inputs: MissingInput[];
  conflicts: string[];
  created_at: string;
  frozen_at?: string;
  provider: string;
  qualitative: boolean;
}

export interface Assessment {
  option_id: string;
  impact_score: number;
  confidence: number;
  evidence_quality: number;
  metrics: Record<string, number | string | null>;
  rationale: string;
  assumptions: string[];
  evidence_ids: string[];
  risks: string[];
  mitigations: string[];
}

export interface Analysis {
  agent: string;
  title: string;
  status: string;
  summary: string;
  assessments: Assessment[];
  latency_ms: number;
  provider: string;
}

export interface Challenge {
  id: string;
  topic: string;
  challenger: string;
  target: string;
  option_id: string;
  claim: string;
  counterclaim: string;
  evidence_ids: string[];
}

export interface Rebuttal {
  challenge_id: string;
  agent: string;
  position: string;
  response: string;
  revised_impact_score?: number;
  concession?: string;
  evidence_ids: string[];
}

export interface Score {
  option_id: string;
  label: string;
  total: number;
  contributions: Record<string, number>;
  metrics: Record<string, number | string | null>;
}

export interface Recommendation {
  recommended_option_id: string;
  recommended_option_label: string;
  strength: "strong" | "conditional";
  scorecard: Score[];
  rationale: string;
  dissenting_views: string[];
  mitigations: string[];
  change_conditions: string[];
  evidence_ids: string[];
  qualitative: boolean;
}

export interface TimelineEvent {
  sequence: number;
  timestamp: string;
  stage: string;
  message: string;
  agent?: string;
}

export interface Simulation {
  id: string;
  company: CompanyIdentity;
  template: Template;
  question: string;
  inputs: Record<string, unknown>;
  options: DecisionOption[];
  status: Status;
  created_at: string;
  updated_at: string;
  research?: ResearchBundle;
  assumptions: Array<{ input_id: string; label: string; value: number | string; unit?: string }>;
  analyses: Analysis[];
  challenges: Challenge[];
  rebuttals: Rebuttal[];
  recommendation?: Recommendation;
  decision?: { action: string; note: string; decided_at: string };
  events: TimelineEvent[];
  telemetry: Record<string, number | string | boolean | string[]>;
  error?: string;
}
