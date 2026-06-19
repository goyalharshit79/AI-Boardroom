import fs from "node:fs/promises";
import {
  Presentation,
  PresentationFile,
} from "file:///C:/Users/goyal/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/@oai/artifact-tool/dist/artifact_tool.mjs";

const OUT = "D:/Projects/Hackathon/outputs/AI-Boardroom-Hackathon-Deck.pptx";
const TMP = "D:/Projects/Hackathon/.deck-work/hackathon-ai-boardroom/tmp";

const C = {
  bg: "#07100B",
  panel: "#0E1812",
  panel2: "#132119",
  green: "#76B900",
  lime: "#A8E063",
  white: "#F0F6F2",
  muted: "#9FB1A5",
  line: "#274032",
  cyan: "#55C2FF",
  violet: "#B38CFF",
  amber: "#F2C94C",
  coral: "#FF786B",
};

const deck = Presentation.create({ slideSize: { width: 1280, height: 720 } });

function addShape(slide, geometry, left, top, width, height, fill, lineFill = "none", lineWidth = 0, borderRadius) {
  return slide.shapes.add({
    geometry,
    position: { left, top, width, height },
    fill,
    line: { style: "solid", fill: lineFill, width: lineWidth },
    ...(borderRadius ? { borderRadius } : {}),
  });
}

function addText(slide, text, left, top, width, height, size = 18, color = C.white, bold = false, align = "left", font = "Aptos") {
  const item = addShape(slide, "textbox", left, top, width, height, "none");
  item.text = text;
  item.text.style = {
    fontSize: size,
    color,
    bold,
    fontFamily: font,
    alignment: align,
    verticalAlignment: "middle",
    wrap: true,
  };
  return item;
}

function addBoxText(slide, text, left, top, width, height, fill, size = 18, color = C.white, bold = false, align = "center", stroke = C.line) {
  const item = addShape(slide, "roundRect", left, top, width, height, fill, stroke, 1, "rounded-xl");
  item.text = text;
  item.text.style = {
    fontSize: size,
    color,
    bold,
    fontFamily: bold ? "Aptos Display" : "Aptos",
    alignment: align,
    verticalAlignment: "middle",
    wrap: true,
  };
  return item;
}

function addTitle(slide, kicker, headline, subtitle = "") {
  addShape(slide, "rect", 0, 0, 1280, 8, C.green);
  addText(slide, kicker.toUpperCase(), 56, 32, 600, 24, 12, C.lime, true);
  addText(slide, headline, 56, 61, 1168, 58, 34, C.white, true, "left", "Aptos Display");
  if (subtitle) addText(slide, subtitle, 56, 119, 1120, 38, 16, C.muted);
}

function addFooter(slide, number, source = "AI Boardroom | Hackathon submission") {
  addText(slide, source, 56, 681, 940, 18, 9, "#667A6D");
  addText(slide, String(number).padStart(2, "0"), 1160, 677, 64, 22, 11, C.muted, true, "right");
}

function addPill(slide, text, left, top, width, color = C.green) {
  return addBoxText(slide, text, left, top, width, 28, "#0B160E", 11, color, true, "center", color);
}

function addCircle(slide, centerX, centerY, diameter, fill, text = "", textColor = C.white, size = 16) {
  const item = addShape(slide, "ellipse", centerX - diameter / 2, centerY - diameter / 2, diameter, diameter, fill, fill, 1);
  if (text) {
    item.text = text;
    item.text.style = {
      fontSize: size,
      color: textColor,
      bold: true,
      fontFamily: "Aptos Display",
      alignment: "center",
      verticalAlignment: "middle",
    };
  }
  return item;
}

function addArrow(slide, x1, y1, x2, y2, color = C.green) {
  const thickness = 4;
  if (Math.abs(y2 - y1) < 5) {
    addShape(slide, "rect", x1, y1 - thickness / 2, x2 - x1 - 12, thickness, color);
    addShape(slide, "triangle", x2 - 16, y1 - 8, 18, 16, color);
  } else {
    addShape(slide, "rect", x1 - thickness / 2, y1, thickness, y2 - y1 - 12, color);
    const tri = addShape(slide, "triangle", x1 - 8, y2 - 16, 16, 18, color);
    tri.rotation = 90;
  }
}

function newSlide() {
  const slide = deck.slides.add();
  slide.background.fill = C.bg;
  return slide;
}

// 1 — Cover
{
  const s = newSlide();
  addShape(s, "rect", 0, 0, 1280, 8, C.green);
  addPill(s, "NVIDIA AGENTIC AI · HACKATHON", 56, 48, 250);
  addText(s, "AI Boardroom", 56, 123, 650, 82, 60, C.white, true, "left", "Aptos Display");
  addText(s, "Stress-test strategic decisions\nbefore reality does.", 56, 210, 650, 126, 38, C.lime, true, "left", "Aptos Display");
  addText(s, "An evidence-first multi-agent workflow that researches, debates, and recommends — while keeping the human accountable.", 56, 357, 610, 88, 20, C.muted);
  addBoxText(s, "WORKING MVP", 56, 488, 145, 42, C.green, 13, C.bg, true);
  addText(s, "React · FastAPI · Firecrawl · NVIDIA NIM · SQLite", 218, 489, 450, 40, 14, C.muted);

  addShape(s, "ellipse", 795, 108, 360, 360, "none", C.line, 2);
  addShape(s, "ellipse", 850, 163, 250, 250, "none", "#1A3324", 2);
  addCircle(s, 975, 288, 110, C.panel2, "STRATEGY", C.lime, 17);
  const nodes = [
    [835, 173, "F", C.green],
    [1111, 182, "C", C.cyan],
    [1153, 350, "M", C.violet],
    [1007, 455, "O", C.amber],
    [806, 368, "R", C.coral],
  ];
  for (const [x, y, t, color] of nodes) addCircle(s, x, y, 54, C.panel, t, color, 21);
  addText(s, "Finance", 778, 201, 110, 24, 11, C.muted, true, "center");
  addText(s, "Customer", 1067, 210, 120, 24, 11, C.muted, true, "center");
  addText(s, "Market", 1100, 380, 110, 24, 11, C.muted, true, "center");
  addText(s, "Operations", 951, 485, 120, 24, 11, C.muted, true, "center");
  addText(s, "Risk", 760, 397, 90, 24, 11, C.muted, true, "center");
  addText(s, "Research → Debate → Recommendation", 796, 551, 360, 30, 15, C.white, true, "center");
  addFooter(s, 1);
}

// 2 — Problem
{
  const s = newSlide();
  addTitle(s, "Problem", "High-stakes decisions still move at the speed of meetings", "Enterprise strategy is fragmented across departments, documents, and conflicting incentives.");

  addBoxText(s, "WEEKS", 56, 190, 230, 118, C.panel, 44, C.coral, true);
  addText(s, "to coordinate cross-functional feedback", 72, 276, 198, 50, 14, C.muted, false, "center");
  addBoxText(s, "SILOS", 314, 190, 230, 118, C.panel, 44, C.amber, true);
  addText(s, "Finance, customer, operations, legal and market data disagree", 330, 268, 198, 62, 14, C.muted, false, "center");
  addBoxText(s, "BLIND SPOTS", 572, 190, 230, 118, C.panel, 36, C.violet, true);
  addText(s, "Downstream consequences surface after capital is committed", 588, 268, 198, 62, 14, C.muted, false, "center");

  addText(s, "TODAY'S WORKFLOW", 56, 380, 220, 24, 12, C.lime, true);
  const labels = ["Proposal", "Department reports", "More meetings", "Executive guess"];
  let x = 56;
  for (let i = 0; i < labels.length; i++) {
    addBoxText(s, labels[i], x, 430, i === 1 ? 240 : 180, 76, C.panel2, 17, C.white, true);
    if (i < labels.length - 1) addArrow(s, x + (i === 1 ? 240 : 180) + 10, 468, x + (i === 1 ? 240 : 180) + 70, 468, "#536A5B");
    x += i === 1 ? 310 : 250;
  }
  addShape(s, "rect", 56, 557, 1168, 70, "#1A120E", C.coral, 1);
  addText(s, "The missing capability: stress-test one decision across every function — simultaneously, adversarially, and with evidence.", 86, 568, 1108, 48, 22, C.white, true, "center", "Aptos Display");
  addFooter(s, 2, "Problem framing: user concept and implemented workflow");
}

// 3 — Solution
{
  const s = newSlide();
  addTitle(s, "Solution", "Replace the chatbot with a digital boardroom", "AI Boardroom converts a strategic question into a researched, challenged, and auditable recommendation.");
  addText(s, "LINEAR ASSISTANT", 56, 188, 250, 24, 12, C.muted, true);
  addBoxText(s, "User", 56, 231, 140, 66, C.panel2, 18, C.white, true);
  addArrow(s, 210, 264, 286, 264, "#536A5B");
  addBoxText(s, "One AI answer", 300, 231, 210, 66, C.panel2, 18, C.white, true);
  addText(s, "Fast — but unchallenged", 300, 312, 210, 28, 14, C.coral, true, "center");

  addText(s, "AI BOARDROOM", 650, 188, 250, 24, 12, C.lime, true);
  addBoxText(s, "Strategic question", 650, 231, 200, 66, C.panel2, 17, C.white, true);
  addArrow(s, 864, 264, 934, 264, C.green);
  addBoxText(s, "Five experts", 948, 231, 170, 66, C.panel2, 17, C.white, true);
  addArrow(s, 1128, 264, 1192, 264, C.green);
  addCircle(s, 1200, 264, 60, C.green, "✓", C.bg, 25);
  addText(s, "Evidence → Debate → Judge", 675, 312, 470, 28, 14, C.lime, true, "center");

  const agents = [
    ["FINANCE", "Revenue, margin, investment", C.green],
    ["CUSTOMER", "Demand, loyalty, adoption", C.cyan],
    ["MARKET", "Competition and retaliation", C.violet],
    ["OPERATIONS", "Capacity and execution", C.amber],
    ["RISK", "Regulation and downside", C.coral],
  ];
  agents.forEach(([name, desc, color], i) => {
    const cx = 70 + i * 236;
    addShape(s, "roundRect", cx, 410, 210, 150, C.panel, color, 2, "rounded-xl");
    addCircle(s, cx + 28, 440, 18, color);
    addText(s, name, cx + 48, 424, 145, 28, 15, color, true);
    addText(s, desc, cx + 18, 465, 174, 64, 14, C.muted, false, "center");
  });
  addBoxText(s, "STRATEGY JUDGE", 443, 593, 394, 54, "#102218", 18, C.lime, true, "center", C.green);
  addFooter(s, 3);
}

// 4 — Workflow
{
  const s = newSlide();
  addTitle(s, "Product workflow", "Six controlled stages turn public evidence into a decision", "Two human checkpoints prevent the system from researching the wrong company or debating weak evidence.");
  const stages = [
    ["1", "Resolve", "Confirm legal name,\nticker and website", C.cyan],
    ["2", "Research", "Search and scrape\n12–18 sources", C.green],
    ["3", "Review", "Approve sources and\nsupply assumptions", C.amber],
    ["4", "Analyze", "Five experts score\nthree alternatives", C.violet],
    ["5", "Debate", "Challenge the top\ncontradictions", C.coral],
    ["6", "Decide", "Rank options and\nrecord human action", C.lime],
  ];
  stages.forEach(([num, name, desc, color], i) => {
    const x = 56 + i * 194;
    if (i < 5) addArrow(s, x + 154, 286, x + 196, 286, "#34513D");
    addShape(s, "roundRect", x, 207, 164, 190, C.panel, color, 2, "rounded-xl");
    addCircle(s, x + 32, 240, 34, color, num, C.bg, 15);
    addText(s, name, x + 20, 268, 124, 38, 20, C.white, true, "center", "Aptos Display");
    addText(s, desc, x + 14, 316, 136, 64, 13, C.muted, false, "center");
  });
  addShape(s, "roundRect", 56, 447, 1168, 150, "#0A160E", C.line, 1, "rounded-xl");
  addText(s, "THE CONTROL LOOP", 82, 466, 220, 24, 12, C.lime, true);
  addText(s, "Identity checkpoint", 82, 513, 190, 28, 16, C.white, true);
  addText(s, "prevents wrong-company research", 82, 543, 220, 30, 13, C.muted);
  addArrow(s, 320, 539, 420, 539, C.green);
  addText(s, "Evidence checkpoint", 443, 513, 190, 28, 16, C.white, true);
  addText(s, "freezes facts before debate", 443, 543, 220, 30, 13, C.muted);
  addArrow(s, 682, 539, 782, 539, C.green);
  addText(s, "Executive checkpoint", 805, 513, 200, 28, 16, C.white, true);
  addText(s, "keeps accountability human", 805, 543, 240, 30, 13, C.muted);
  addFooter(s, 4);
}

// 5 — Differentiation
{
  const s = newSlide();
  addTitle(s, "Why it is different", "The debate is the product — not decorative agent chatter", "Every challenge operates on one frozen evidence bundle, so disagreement remains traceable.");
  addShape(s, "roundRect", 56, 190, 540, 410, "#101512", "#34463A", 1, "rounded-xl");
  addText(s, "ORDINARY MULTI-AGENT DEMO", 86, 215, 450, 28, 14, C.muted, true);
  const weak = [
    "Agents browse independently",
    "Facts change mid-conversation",
    "Parallel reports rarely conflict",
    "Final answer hides weighting",
  ];
  weak.forEach((item, i) => {
    addCircle(s, 94, 286 + i * 67, 22, "#2B1917", "×", C.coral, 14);
    addText(s, item, 118, 268 + i * 67, 420, 44, 17, "#B8C5BC");
  });

  addShape(s, "roundRect", 628, 190, 596, 410, "#0D1C12", C.green, 2, "rounded-xl");
  addText(s, "AI BOARDROOM", 658, 215, 450, 28, 14, C.lime, true);
  const strong = [
    "Research once; freeze the evidence",
    "Detect opposing scores automatically",
    "Debate the highest-impact contradictions",
    "Expose confidence, citations and weights",
  ];
  strong.forEach((item, i) => {
    addCircle(s, 670, 286 + i * 67, 22, "#173016", "✓", C.lime, 13);
    addText(s, item, 696, 268 + i * 67, 475, 44, 17, C.white, i === 2);
  });
  addBoxText(s, "Result: the recommendation visibly changes when an expert concedes a weak assumption.", 658, 531, 536, 46, "#14261A", 15, C.lime, true, "center", "#274E30");
  addFooter(s, 5);
}

// 6 — Case study
{
  const s = newSlide();
  addTitle(s, "Live case study", "Should NVIDIA launch a managed AI agent platform for mid-market companies?", "A real web-researched product-launch simulation executed against the working MVP.");
  addShape(s, "roundRect", 56, 190, 456, 400, C.panel, C.line, 1, "rounded-xl");
  addText(s, "BOARD MEMO", 84, 218, 180, 24, 12, C.lime, true);
  addText(s, "Company", 84, 270, 100, 24, 12, C.muted, true);
  addText(s, "NVIDIA Corporation", 84, 294, 340, 34, 24, C.white, true, "left", "Aptos Display");
  addText(s, "Decision template", 84, 358, 140, 24, 12, C.muted, true);
  addText(s, "Product launch", 84, 382, 280, 30, 20, C.white, true);
  addText(s, "Target segment", 84, 440, 140, 24, 12, C.muted, true);
  addText(s, "Mid-market companies", 84, 464, 300, 30, 20, C.white, true);
  addPill(s, "PUBLIC WEB + APPROVED ASSUMPTIONS", 84, 526, 305, C.green);

  const opts = [
    ["DELAY", "Gather more evidence", "8.24", C.muted],
    ["LIMITED LAUNCH", "Controlled cohort", "27.55", C.green],
    ["FULL LAUNCH", "Broad market entry", "6.54", C.coral],
  ];
  opts.forEach(([name, desc, score, color], i) => {
    const y = 190 + i * 137;
    addShape(s, "roundRect", 560, y, 664, 112, i === 1 ? "#102619" : C.panel, color, i === 1 ? 2 : 1, "rounded-xl");
    addText(s, name, 590, y + 18, 280, 28, 17, color, true);
    addText(s, desc, 590, y + 52, 300, 30, 15, C.muted);
    addText(s, score, 1020, y + 18, 150, 60, 38, color, true, "right", "Aptos Display");
    addText(s, "weighted score", 1020, y + 74, 150, 18, 10, C.muted, false, "right");
    if (i === 1) addPill(s, "RECOMMENDED", 858, y + 20, 132, C.green);
  });
  addFooter(s, 6, "Verified live run: June 19, 2026");
}

// 7 — Results
{
  const s = newSlide();
  addTitle(s, "Results", "One run produced an auditable recommendation in under three minutes", "The complete flow used live Firecrawl research and five successful NVIDIA NIM expert responses.");
  const kpis = [
    ["15", "selected web sources", C.cyan],
    ["11", "grounded evidence claims", C.violet],
    ["5 / 5", "NVIDIA NIM agents completed", C.green],
    ["85.8 s", "analysis + debate + synthesis", C.amber],
  ];
  kpis.forEach(([value, label, color], i) => {
    const x = 56 + i * 292;
    addShape(s, "roundRect", x, 178, 268, 138, C.panel, color, 1.5, "rounded-xl");
    addText(s, value, x + 20, 194, 228, 62, 46, color, true, "center", "Aptos Display");
    addText(s, label, x + 20, 259, 228, 36, 14, C.muted, true, "center");
  });

  addShape(s, "roundRect", 56, 353, 720, 270, C.panel, C.line, 1, "rounded-xl");
  addText(s, "OPTION SCORECARD", 82, 372, 260, 24, 12, C.lime, true);
  s.charts.add("bar", {
    position: { left: 82, top: 408, width: 650, height: 180 },
    categories: ["Limited launch", "Delay", "Full launch"],
    series: [{ name: "Weighted score", values: [27.55, 8.24, 6.54], fill: C.green }],
    hasLegend: false,
    dataLabels: { showValue: true, position: "outEnd" },
    xAxis: { min: 0, max: 30, majorUnit: 10, majorGridlines: { style: "solid", fill: "#22352A", width: 1 } },
    yAxis: { majorGridlines: { style: "solid", fill: "none", width: 0 } },
  });

  addShape(s, "roundRect", 810, 353, 414, 270, "#102218", C.green, 2, "rounded-xl");
  addText(s, "FINAL OUTCOME", 840, 376, 220, 24, 12, C.lime, true);
  addText(s, "LIMITED\nLAUNCH", 840, 410, 330, 92, 40, C.white, true, "left", "Aptos Display");
  addText(s, "Conditional recommendation", 840, 507, 300, 28, 16, C.amber, true);
  addText(s, "Pilot with adoption, support-load and unit-economics stop conditions.", 840, 545, 330, 56, 15, C.muted);
  addFooter(s, 7, "Metrics from verified live run ID 7994086…");
}

// 8 — Architecture
{
  const s = newSlide();
  addTitle(s, "Technical architecture", "NVIDIA reasoning sits inside a typed, observable workflow", "Research, calculation, debate and persistence remain separate — making the system testable and replaceable.");

  const layers = [
    ["EXPERIENCE", "React + TypeScript\nGuided dashboard · live SSE timeline", C.cyan, 184],
    ["ORCHESTRATION", "FastAPI + Pydantic\nTyped workflow · retries · schema validation", C.green, 298],
    ["INTELLIGENCE", "NVIDIA NIM\nNemotron Super 49B · five experts · Strategy judge", C.violet, 412],
    ["EVIDENCE", "Firecrawl + deterministic calculators\nSearch · scrape · citations · scenario math", C.amber, 526],
  ];
  layers.forEach(([label, desc, color, y]) => {
    addShape(s, "roundRect", 56, y, 760, 94, C.panel, color, 2, "rounded-xl");
    addBoxText(s, label, 76, y + 20, 160, 54, "#0B160E", 13, color, true, "center", color);
    addText(s, desc, 265, y + 12, 510, 70, 17, C.white, true);
  });

  addShape(s, "roundRect", 866, 184, 358, 410, "#0B160E", C.line, 1, "rounded-xl");
  addText(s, "RUN STATE", 896, 208, 180, 24, 12, C.lime, true);
  const states = [
    ["SQLite", "Research snapshot + decisions"],
    ["Frozen bundle", "Sources cannot change during debate"],
    ["Telemetry", "Latency, provider, status and failures"],
    ["Optional NeMo", "NVIDIA Agent Toolkit integration path"],
  ];
  states.forEach(([name, desc], i) => {
    const y = 252 + i * 78;
    addCircle(s, 904, y + 17, 18, C.green);
    addText(s, name, 926, y, 230, 28, 16, C.white, true);
    addText(s, desc, 926, y + 28, 250, 34, 12, C.muted);
  });
  addBoxText(s, "Docker Compose", 896, 548, 298, 38, C.panel2, 14, C.white, true);
  addFooter(s, 8, "Stack: project source, NVIDIA NIM, Firecrawl");
}

// 9 — Trust
{
  const s = newSlide();
  addTitle(s, "Trust by design", "The system knows when public data is not enough", "A strategic simulator must expose uncertainty rather than manufacture confidence.");
  const controls = [
    ["SOURCE QUALITY", "Official filings and company sources rank above secondary reporting.", C.cyan],
    ["PROMPT INJECTION", "Web content is sanitized and treated only as untrusted evidence.", C.coral],
    ["MISSING DATA", "Private metrics trigger assumptions or a clearly labeled qualitative mode.", C.amber],
    ["CITATION LOCK", "Agents may cite only claims inside the frozen research bundle.", C.green],
    ["MODEL RESILIENCE", "Retries, timeout controls and deterministic fallback preserve the demo.", C.violet],
    ["HUMAN AUTHORITY", "The executive accepts, rejects or conditions the recommendation.", C.lime],
  ];
  controls.forEach(([name, desc, color], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 56 + col * 584;
    const y = 180 + row * 144;
    addShape(s, "roundRect", x, y, 552, 116, C.panel, color, 1.5, "rounded-xl");
    addCircle(s, x + 34, y + 34, 28, color, "✓", C.bg, 14);
    addText(s, name, x + 58, y + 18, 450, 30, 14, color, true);
    addText(s, desc, x + 24, y + 56, 504, 48, 14, C.muted);
  });
  addBoxText(s, "Decision support — never autonomous business execution.", 300, 620, 680, 42, "#122419", 17, C.white, true, "center", C.green);
  addFooter(s, 9);
}

// 10 — Impact and roadmap
{
  const s = newSlide();
  addShape(s, "rect", 0, 0, 1280, 8, C.green);
  addPill(s, "IMPACT + ROADMAP", 56, 42, 180);
  addText(s, "From weeks of coordination\nto minutes of informed challenge.", 56, 102, 760, 126, 44, C.white, true, "left", "Aptos Display");
  addText(s, "AI Boardroom makes strategic friction visible before the organization pays for it.", 56, 243, 690, 60, 20, C.lime, true);

  const roadmap = [
    ["NOW", "3 decision templates\nPublic-company research\nHuman approval", C.green],
    ["NEXT", "Private document upload\nEnterprise connectors\nEditable score weights", C.cyan],
    ["SCALE", "Decision memory\nEvaluation benchmarks\nPortfolio simulation", C.violet],
  ];
  roadmap.forEach(([stage, desc, color], i) => {
    const x = 56 + i * 318;
    addShape(s, "roundRect", x, 348, 286, 190, C.panel, color, 1.5, "rounded-xl");
    addText(s, stage, x + 22, 366, 150, 28, 14, color, true);
    addText(s, desc, x + 22, 408, 242, 94, 17, C.white, true);
    if (i < 2) addArrow(s, x + 290, 443, x + 316, 443, color);
  });
  addShape(s, "roundRect", 1000, 348, 224, 190, "#102619", C.green, 2, "rounded-xl");
  addText(s, "THE ASK", 1024, 368, 170, 24, 12, C.lime, true);
  addText(s, "Back the platform that turns evidence into executive foresight.", 1024, 406, 176, 104, 22, C.white, true, "left", "Aptos Display");
  addBoxText(s, "AI BOARDROOM", 56, 585, 1168, 58, C.green, 24, C.bg, true, "center", C.green);
  addFooter(s, 10, "Sources: project implementation, verified live run, NVIDIA and Firecrawl docs");
}

await fs.mkdir(`${TMP}/slides`, { recursive: true });
await fs.mkdir(`${TMP}/layout`, { recursive: true });
await fs.mkdir(`${TMP}/preview`, { recursive: true });
await fs.mkdir(`${TMP}/qa`, { recursive: true });
await fs.mkdir("D:/Projects/Hackathon/outputs", { recursive: true });

for (const [index, slide] of deck.slides.items.entries()) {
  const stem = `slide-${String(index + 1).padStart(2, "0")}`;
  const png = await deck.export({ slide, format: "png", scale: 1 });
  await fs.writeFile(`${TMP}/slides/${stem}.png`, new Uint8Array(await png.arrayBuffer()));
  const layout = await slide.export({ format: "layout" });
  await fs.writeFile(`${TMP}/layout/${stem}.layout.json`, await layout.text());
}

const montage = await deck.export({ format: "png", montage: true, scale: 0.5 });
await fs.writeFile(`${TMP}/preview/deck-montage.png`, new Uint8Array(await montage.arrayBuffer()));

const pptx = await PresentationFile.exportPptx(deck);
await pptx.save(OUT);
console.log(JSON.stringify({ out: OUT, slides: deck.slides.items.length }));
