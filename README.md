# AI Boardroom - Web-Researched Decision Simulator

AI Boardroom researches a public company, freezes a cited evidence snapshot, and asks five specialized AI executives to debate a strategic decision. It supports pricing, market expansion, and product launch decisions.

## What it does

- Resolves company identity and requires explicit confirmation.
- Uses Firecrawl v2 search followed by selective page scraping.
- Prioritizes official sources, removes duplicate URLs, filters prompt injection, and hashes source content.
- Pauses for source review and missing private assumptions.
- Builds three decision alternatives with template-specific deterministic calculators.
- Runs five evidence-grounded NVIDIA NIM agents and detects their largest disagreements.
- Produces a weighted recommendation with citations, safeguards, dissent, and human approval.
- Switches to conditional qualitative analysis rather than inventing unavailable metrics.
- Stores research snapshots, recommendations, and decisions in SQLite for auditability.

## Quick start

1. Copy `.env.example` to `.env`.
2. Add `FIRECRAWL_API_KEY` for live web research.
3. Add `NVIDIA_API_KEY` for NVIDIA NIM reasoning.
   The default `NIM_TIMEOUT_SECONDS=90` accommodates structured responses from the 49B Nemotron model.
4. Start the backend:

   ```powershell
   cd backend
   python -m uvicorn app.main:app --reload --port 8000
   ```

5. Start the frontend:

   ```powershell
   cd frontend
   npm.cmd install
   npm.cmd run dev
   ```

6. Open `http://localhost:5173`.

Without API keys, the app uses the offline Northstar demo while retaining the same research-review and boardroom workflow.

## User flow

1. Choose pricing, market expansion, or product launch.
2. Enter a public company and strategic question.
3. Confirm the resolved company identity.
4. Review the bounded Firecrawl research snapshot.
5. Add private assumptions or continue qualitatively.
6. Freeze evidence and convene the five-agent board.
7. Inspect debate, recommendation, safeguards, and citations.
8. Accept, reject, or conditionally accept.

## API

- `POST /api/companies/resolve`
- `POST /api/simulations`
- `GET /api/simulations/{id}`
- `GET /api/simulations/{id}/research`
- `POST /api/simulations/{id}/research-approval`
- `GET /api/simulations/{id}/events`
- `POST /api/simulations/{id}/decision`

## Verification

```powershell
cd backend
python -m pytest

cd ../frontend
npm.cmd run build
```

Tests cover identity resolution, source priority and deduplication, prompt-injection containment, all three calculators, research gating, citation validation, qualitative recommendations, persistence, and executive decisions.
