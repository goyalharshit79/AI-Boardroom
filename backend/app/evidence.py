from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from .models import EvidenceCitation, Option


@dataclass
class EvidenceEngine:
    data: dict[str, Any]

    @classmethod
    def load(cls, path: Path) -> "EvidenceEngine":
        return cls(json.loads(path.read_text(encoding="utf-8")))

    def baseline(self) -> dict[str, Any]:
        tiers = self.data["company"]["tiers"]
        arr = sum(t["monthly_price"] * t["customers"] * 12 for t in tiers)
        gross_profit = sum(
            t["monthly_price"] * t["customers"] * 12 * t["gross_margin"] for t in tiers
        )
        customers = sum(t["customers"] for t in tiers)
        weighted_churn = sum(t["monthly_churn"] * t["customers"] for t in tiers) / customers
        return {
            "company": self.data["company"]["name"],
            "arr": round(arr, 2),
            "gross_margin": round(gross_profit / arr, 4),
            "customers": customers,
            "monthly_churn": round(weighted_churn, 4),
            "capacity_utilization": self.data["operations"]["capacity_utilization"],
            "support_utilization": self.data["operations"]["support_utilization"],
            "top_10_customer_arr_share": self.data["risk"]["top_10_customer_arr_share"],
        }

    def project(self, option: Option) -> dict[str, float]:
        projected_arr = 0.0
        projected_gp = 0.0
        lost_customers = 0.0
        total_customers = 0
        for tier in self.data["company"]["tiers"]:
            total_customers += tier["customers"]
            loss = self.data["elasticity"][tier["name"]][str(option)]
            retained = tier["customers"] * (1 - loss)
            new_price = tier["monthly_price"] * (1 + option / 100)
            projected_arr += retained * new_price * 12
            projected_gp += retained * new_price * 12 * tier["gross_margin"]
            lost_customers += tier["customers"] * loss
        baseline = self.baseline()
        churn = baseline["monthly_churn"] + lost_customers / total_customers / 12
        ticket_lift = (
            self.data["operations"]["incremental_tickets_per_1000_customers_at_10"]
            * total_customers
            / 1000
            * option
            / 10
        )
        return {
            "arr": round(projected_arr, 2),
            "arr_change_pct": round((projected_arr / baseline["arr"] - 1) * 100, 2),
            "gross_profit": round(projected_gp, 2),
            "monthly_churn": round(churn, 4),
            "customers_lost": round(lost_customers),
            "incremental_tickets": round(ticket_lift),
            "pro_price": round(950 * (1 + option / 100), 2),
        }

    def registry(self) -> dict[str, EvidenceCitation]:
        b = self.baseline()
        return {
            "EV-ARR-01": EvidenceCitation(id="EV-ARR-01", label="Baseline ARR", value=f"${b['arr']:,.0f}", quality=1),
            "EV-MARGIN-01": EvidenceCitation(id="EV-MARGIN-01", label="Blended gross margin", value=f"{b['gross_margin']:.1%}", quality=1),
            "EV-CHURN-01": EvidenceCitation(id="EV-CHURN-01", label="24-month cohort history", value=self.data["cohort_history"]["evidence_note"], quality=.95),
            "EV-SENT-01": EvidenceCitation(id="EV-SENT-01", label="Customer sentiment", value=f"NPS {self.data['sentiment']['nps']}; {self.data['sentiment']['pricing_negative_share']:.0%} pricing-negative", quality=.85),
            "EV-COMP-01": EvidenceCitation(id="EV-COMP-01", label="ApexFlow campaign", value="15% Pro discount, 3 months remaining", quality=.9),
            "EV-OPS-01": EvidenceCitation(id="EV-OPS-01", label="Operational readiness", value=f"{self.data['operations']['support_utilization']:.0%} support utilization; {self.data['operations']['billing_change_lead_days']} day lead", quality=.95),
            "EV-RISK-01": EvidenceCitation(id="EV-RISK-01", label="Customer concentration", value=f"Top 10 represent {self.data['risk']['top_10_customer_arr_share']:.0%} of ARR", quality=.95),
            "EV-CONTRACT-01": EvidenceCitation(id="EV-CONTRACT-01", label="Contract constraints", value=f"{self.data['risk']['price_protection_contract_share']:.0%} price protected", quality=1),
        }

    def citations_exist(self, ids: list[str]) -> bool:
        registry = self.registry()
        return all(item in registry for item in ids)
