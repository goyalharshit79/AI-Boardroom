from __future__ import annotations

from typing import Any

from .models import DecisionOption, DecisionTemplate, UserAssumption


def build_options(template: DecisionTemplate, inputs: dict[str, Any]) -> list[DecisionOption]:
    if template == DecisionTemplate.PRICING:
        proposed = float(inputs.get("proposed_change_pct", 10))
        phased = round(proposed / 2, 1)
        return [
            DecisionOption(id="status-quo", label="Status quo", description="Keep current pricing.", intensity=0),
            DecisionOption(id="phased", label=f"Phased {phased:g}% increase", description="Introduce half the proposed change with guardrails.", intensity=.5),
            DecisionOption(id="full", label=f"Full {proposed:g}% increase", description="Implement the complete proposed change.", intensity=1),
        ]
    if template == DecisionTemplate.EXPANSION:
        market = inputs.get("target_market", "target market")
        return [
            DecisionOption(id="no-entry", label="No entry", description=f"Do not enter {market}.", intensity=0),
            DecisionOption(id="pilot", label="Pilot entry", description=f"Run a bounded pilot in {market}.", intensity=.5),
            DecisionOption(id="full-entry", label="Full entry", description=f"Launch full operations in {market}.", intensity=1),
        ]
    product = inputs.get("product", "the product")
    return [
        DecisionOption(id="delay", label="Delay", description=f"Delay {product} and gather more evidence.", intensity=0),
        DecisionOption(id="limited-launch", label="Limited launch", description=f"Launch {product} to a controlled segment.", intensity=.5),
        DecisionOption(id="full-launch", label="Full launch", description=f"Launch {product} broadly.", intensity=1),
    ]


def calculate(
    template: DecisionTemplate, options: list[DecisionOption],
    inputs: dict[str, Any], assumptions: list[UserAssumption],
) -> dict[str, dict[str, float | str | None]]:
    values = {item.input_id: item.value for item in assumptions}
    result: dict[str, dict[str, float | str | None]] = {}
    try:
        if template == DecisionTemplate.PRICING:
            revenue = float(values["baseline_revenue"])
            margin = _ratio(values["gross_margin"])
            retention = _ratio(values["retention_change"])
            proposed = float(inputs.get("proposed_change_pct", 10)) / 100
            for option in options:
                increase = proposed * option.intensity
                realized = revenue * (1 + increase) * (1 - retention * option.intensity)
                result[option.id] = {
                    "projected_revenue": round(realized, 2),
                    "revenue_change_pct": round((realized / revenue - 1) * 100, 2),
                    "projected_gross_profit": round(realized * margin, 2),
                }
        elif template == DecisionTemplate.EXPANSION:
            market = float(values["market_size"])
            investment = float(values["entry_investment"])
            share = _ratio(values["target_share"])
            for option in options:
                revenue = market * share * option.intensity
                cost = investment * option.intensity
                result[option.id] = {
                    "projected_revenue": round(revenue, 2),
                    "investment": round(cost, 2),
                    "payback_years": round(cost / revenue, 2) if revenue > 0 else None,
                }
        else:
            cost = float(values["development_cost"])
            customers = float(values["expected_customers"])
            arpc = float(values["annual_revenue_per_customer"])
            for option in options:
                revenue = customers * arpc * option.intensity
                launch_cost = cost * (.25 + .75 * option.intensity) if option.intensity else cost * .15
                result[option.id] = {
                    "year_one_revenue": round(revenue, 2),
                    "launch_cost": round(launch_cost, 2),
                    "year_one_net": round(revenue - launch_cost, 2),
                }
    except (KeyError, TypeError, ValueError):
        return {option.id: {} for option in options}
    return result


def _ratio(value: float | str) -> float:
    parsed = float(value)
    return parsed / 100 if parsed > 1 else parsed
