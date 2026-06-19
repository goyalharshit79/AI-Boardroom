import type { CompanyIdentity, Simulation, Template } from "./types";

const API = import.meta.env.VITE_API_URL || "";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, options);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || "The request could not be completed.");
  }
  return response.json();
}

export function resolveCompany(query: string) {
  return request<{ candidates: CompanyIdentity[]; provider: string }>("/api/companies/resolve", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
}

export function createSimulation(payload: {
  company: CompanyIdentity; template: Template; question: string; inputs: Record<string, unknown>;
}) {
  return request<{ id: string }>("/api/simulations", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function getSimulation(id: string) {
  return request<Simulation>(`/api/simulations/${id}`);
}

export function approveResearch(
  id: string,
  selected_source_ids: string[],
  assumptions: Array<{ input_id: string; label: string; value: number | string; unit?: string }>,
  continue_qualitatively: boolean,
) {
  return request<Simulation>(`/api/simulations/${id}/research-approval`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ selected_source_ids, assumptions, continue_qualitatively }),
  });
}

export function saveDecision(id: string, action: "accepted" | "rejected" | "conditional", note: string) {
  return request<Simulation>(`/api/simulations/${id}/decision`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, note }),
  });
}

export function eventUrl(id: string) {
  return `${API}/api/simulations/${id}/events`;
}
