/**
 * Exports the Support system maps (Architecture + Runtime) as a solution-design
 * document: <workspace>/docs/solution-design/.
 *
 *   CATHERINE-solution-design.md  Mermaid views, component catalogue,
 *                                 interface catalogue, key flows
 *   architecture.map.json         same JSON the Architecture page offers (layout stripped)
 *   runtime.map.json              same JSON the Runtime page offers (layout stripped)
 *
 * Source of truth stays src/constants/{architecture,runtime}Model.ts; the
 * output is generated, so re-run after editing a model:
 *   bun run docs:solution-design
 */

import fs from "fs";
import path from "path";

import * as architectureModel from "../src/constants/architectureModel";
import * as runtimeModel from "../src/constants/runtimeModel";
import { buildSystemMap } from "../src/utils/systemMap";

type Layer = { id: string; label: string; color: string; description: string };
type EdgeKind = { label: string; color: string };
type MapNode = { id: string; layer: string; label: string; subtitle?: string; description?: string; files?: string[]; [k: string]: unknown };
type MapEdge = { id: string; source: string; target: string; kind: string; label: string };
type FlowStep = { step: number; from: string; to: string; reverse: boolean; action?: string; detail?: string };
type Flow = { id: string; name: string; category: string; ref?: string; summary?: string; steps: FlowStep[] };
type SystemMap = {
    meta: Record<string, unknown> & { title: string; system?: string; mapVerifiedAt?: string; caveats?: string[]; conventions?: Record<string, string>; stack?: Record<string, string> };
    layers: Layer[];
    edgeKinds: Record<string, EdgeKind>;
    nodes: MapNode[];
    edges: MapEdge[];
    flows: Flow[];
    layout: { columns: Array<{ layer: string; nodes: string[] }>; band: { layer: string; nodes: Array<{ id: string }> } };
};

const KNOWN_NODE_KEYS = new Set(["id", "layer", "label", "subtitle", "description", "files"]);

const mid = (id: string) => id.replace(/[^A-Za-z0-9_]/g, "_");

/** Text safe inside a quoted Mermaid label. */
const mText = (s: unknown) =>
    String(s ?? "")
        .replace(/"/g, "#quot;")
        .replace(/</g, "#lt;")
        .replace(/>/g, "#gt;")
        .replace(/\|/g, "#124;")
        .replace(/[\r\n]+/g, " ");

/** Text safe as a sequence-diagram message (no `;`, `#` or `:` statement breakers). */
const seqText = (s: unknown) =>
    String(s ?? "")
        .replace(/[;#]/g, ",")
        .replace(/[\r\n]+/g, " ")
        .trim() || "…";

const cell = (s: unknown) => String(s ?? "").replace(/\|/g, "\\|").replace(/[\r\n]+/g, " ");

const anchor = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9 -]/g, "").trim().replace(/\s+/g, "-");

function arrowFor(kind: string): string {
    switch (kind) {
        case "call":
            return "-->";
        case "http":
        case "sql":
            return "==>";
        default:
            return "-.->";
    }
}

function flowchart(map: SystemMap, direction: "LR" | "TB"): string {
    const byId = new Map(map.nodes.map((n) => [n.id, n]));
    const layerOf = new Map(map.layers.map((l) => [l.id, l]));
    const groups = [...map.layout.columns, { layer: map.layout.band.layer, nodes: map.layout.band.nodes.map((n) => n.id) }];
    const out: string[] = ["```mermaid", `flowchart ${direction}`];

    for (const g of groups) {
        const layer = layerOf.get(g.layer);
        out.push(`    subgraph L_${mid(g.layer)}["${mText(layer?.label ?? g.layer)}"]`);
        out.push("        direction TB");
        for (const id of g.nodes) {
            const n = byId.get(id);
            if (!n) continue;
            const sub = n.subtitle ? `<br/><small>${mText(n.subtitle)}</small>` : "";
            out.push(`        ${mid(id)}["<b>${mText(n.label)}</b>${sub}"]:::${mid(n.layer)}`);
        }
        out.push("    end");
    }

    // Edge labels are omitted on purpose: ~100 labelled edges are unreadable;
    // the interface catalogue lists every edge with its label.
    map.edges.forEach((e, i) => {
        out.push(`    ${mid(e.source)} ${arrowFor(e.kind)} ${mid(e.target)}`);
        const color = map.edgeKinds[e.kind]?.color;
        if (color) out.push(`    linkStyle ${i} stroke:${color}`);
    });

    for (const l of map.layers) {
        out.push(`    classDef ${mid(l.id)} fill:${l.color}22,stroke:${l.color},color:#111`);
    }
    out.push("```");
    return out.join("\n");
}

/** One node per layer; one edge per layer pair, labelled with the edge kinds and counts. */
function layerContext(map: SystemMap, direction: "LR" | "TB"): string {
    const layerOfNode = new Map(map.nodes.map((n) => [n.id, n.layer]));
    const pairs = new Map<string, Map<string, number>>();
    for (const e of map.edges) {
        const from = layerOfNode.get(e.source);
        const to = layerOfNode.get(e.target);
        if (!from || !to || from === to) continue;
        const key = `${from}|${to}`;
        const kinds = pairs.get(key) ?? new Map<string, number>();
        kinds.set(e.kind, (kinds.get(e.kind) ?? 0) + 1);
        pairs.set(key, kinds);
    }

    const out: string[] = ["```mermaid", `flowchart ${direction}`];
    for (const l of map.layers) {
        const count = map.nodes.filter((n) => n.layer === l.id).length;
        out.push(`    ${mid(`L_${l.id}`)}["<b>${mText(l.label)}</b><br/><small>${count} components</small>"]:::${mid(l.id)}`);
    }
    for (const [key, kinds] of pairs) {
        const [from, to] = key.split("|");
        const label = [...kinds].map(([k, n]) => `${map.edgeKinds[k]?.label ?? k} ×${n}`).join(", ");
        out.push(`    ${mid(`L_${from}`)} -->|"${mText(label)}"| ${mid(`L_${to}`)}`);
    }
    for (const l of map.layers) {
        out.push(`    classDef ${mid(l.id)} fill:${l.color}33,stroke:${l.color},stroke-width:2px,color:#111`);
    }
    out.push("```");
    return out.join("\n");
}

function layerOverview(map: SystemMap): string {
    const rows = map.layers.map((l) => {
        const n = map.nodes.filter((x) => x.layer === l.id).length;
        return `| ${cell(l.label)} | ${n} | ${cell(l.description)} |`;
    });
    return ["| Layer | Components | Responsibility |", "| --- | ---: | --- |", ...rows].join("\n");
}

function edgeLegend(map: SystemMap): string {
    const rows = Object.entries(map.edgeKinds).map(([k, v]) => {
        const count = map.edges.filter((e) => e.kind === k).length;
        return `| \`${k}\` | ${cell(v.label)} | \`${arrowFor(k)}\` | ${count} |`;
    });
    return ["| Kind | Meaning | Arrow | Edges |", "| --- | --- | --- | ---: |", ...rows].join("\n");
}

function formatExtra(v: unknown): string {
    if (Array.isArray(v)) return v.map((x) => `\`${cell(x)}\``).join("<br/>");
    if (v && typeof v === "object") return `\`${cell(JSON.stringify(v))}\``;
    return cell(v);
}

function componentCatalogue(map: SystemMap, headingLevel: string): string {
    const out: string[] = [];
    for (const l of map.layers) {
        const nodes = map.nodes.filter((n) => n.layer === l.id);
        if (!nodes.length) continue;
        out.push(`${headingLevel} ${l.label}`, "", `_${l.description}_`, "");
        for (const n of nodes) {
            out.push(`**${n.label}** — \`${n.id}\`${n.subtitle ? ` · ${cell(n.subtitle)}` : ""}`, "");
            if (n.description) out.push(n.description, "");
            for (const [k, v] of Object.entries(n)) {
                if (KNOWN_NODE_KEYS.has(k) || v == null) continue;
                out.push(`- _${k}:_ ${formatExtra(v)}`);
            }
            if (n.files?.length) out.push(`- _files:_ ${n.files.map((f) => `\`${f}\``).join(", ")}`);
            out.push("");
        }
    }
    return out.join("\n");
}

function interfaceCatalogue(map: SystemMap): string {
    const label = (id: string) => map.nodes.find((n) => n.id === id)?.label ?? id;
    const out: string[] = [];
    for (const [k, v] of Object.entries(map.edgeKinds)) {
        const edges = map.edges.filter((e) => e.kind === k);
        if (!edges.length) continue;
        out.push(`**${v.label}** (\`${k}\`)`, "", "| From | To | Purpose |", "| --- | --- | --- |");
        for (const e of edges) out.push(`| ${cell(label(e.source))} | ${cell(label(e.target))} | ${cell(e.label) || "—"} |`);
        out.push("");
    }
    return out.join("\n");
}

function flowSection(map: SystemMap, f: Flow, headingLevel: string): string {
    const byId = new Map(map.nodes.map((n) => [n.id, n]));
    const participants: string[] = [];
    for (const s of f.steps) for (const id of [s.from, s.to]) if (!participants.includes(id)) participants.push(id);

    const seq = ["```mermaid", "sequenceDiagram", "    autonumber"];
    for (const id of participants) seq.push(`    participant ${mid(id)} as ${seqText(byId.get(id)?.label ?? id)}`);
    for (const s of f.steps) {
        const arrow = s.reverse ? "-->>" : "->>";
        if (s.from === s.to) seq.push(`    Note over ${mid(s.from)}: ${seqText(s.action)}`);
        else seq.push(`    ${mid(s.from)}${arrow}${mid(s.to)}: ${seqText(s.action)}`);
    }
    seq.push("```");

    const rows = f.steps.map(
        (s) => `| ${s.step} | ${cell(byId.get(s.from)?.label ?? s.from)} → ${cell(byId.get(s.to)?.label ?? s.to)} | ${cell(s.action)} | ${cell(s.detail)} |`,
    );

    return [
        `${headingLevel} ${f.name}`,
        "",
        `_Category: ${f.category}${f.ref ? ` · ref: \`${f.ref}\`` : ""}_`,
        "",
        f.summary ?? "",
        "",
        seq.join("\n"),
        "",
        "| # | Hop | Action | Detail |",
        "| ---: | --- | --- | --- |",
        ...rows,
        "",
    ].join("\n");
}

function viewSection(map: SystemMap, num: number, intro: string, direction: "LR" | "TB"): string {
    const m = map.meta;
    const flowsByCat = new Map<string, Flow[]>();
    for (const f of map.flows) flowsByCat.set(f.category, [...(flowsByCat.get(f.category) ?? []), f]);

    return [
        `## ${num}. ${m.title} view`,
        "",
        intro,
        "",
        `> ${m.system ?? ""} — map verified **${m.mapVerifiedAt ?? "n/a"}**. ${map.nodes.length} components, ${map.edges.length} connections, ${map.flows.length} flows.`,
        "",
        `### ${num}.1 Layers`,
        "",
        layerOverview(map),
        "",
        `### ${num}.2 Diagrams`,
        "",
        "**Layer context** — how the layers talk to each other (connection kinds and counts).",
        "",
        layerContext(map, direction),
        "",
        "**Component detail** — every component and connection, coloured by kind. Labels for each connection are in the interface catalogue below.",
        "",
        flowchart(map, direction),
        "",
        edgeLegend(map),
        "",
        `### ${num}.3 Component catalogue`,
        "",
        componentCatalogue(map, "####"),
        `### ${num}.4 Interface catalogue`,
        "",
        interfaceCatalogue(map),
        `### ${num}.5 Key flows`,
        "",
        ...[...flowsByCat.entries()].flatMap(([cat, flows]) => [
            `- **${cat}:** ${flows.map((f) => `[${f.name}](#${anchor(f.name)})`).join(", ")}`,
        ]),
        "",
        ...map.flows.map((f) => flowSection(map, f, "####")),
        m.caveats?.length ? `### ${num}.6 Caveats\n\n${m.caveats.map((c) => `- ${c}`).join("\n")}\n` : "",
    ].join("\n");
}

function document(arch: SystemMap, rt: SystemMap): string {
    const stack = arch.meta.stack ?? {};
    const conv = { ...(arch.meta.conventions ?? {}) };
    const generated = new Date().toISOString().slice(0, 10);

    return [
        "# CATHERINE — Solution Design",
        "",
        `> **Generated** ${generated} by \`Backend/scripts/export-solution-design.ts\` from`,
        "> `Backend/src/constants/architectureModel.ts` and `runtimeModel.ts` (the models behind Support → Architecture / Runtime).",
        "> Do not edit by hand — change the model, then run `bun run docs:solution-design` in `Backend/`.",
        "",
        "## Contents",
        "",
        "1. [Solution overview](#1-solution-overview)",
        "2. [Architecture view](#2-architecture-view)",
        "3. [Runtime view](#3-runtime-view)",
        "4. [Machine-readable exports](#4-machine-readable-exports)",
        "",
        "## 1. Solution overview",
        "",
        `${arch.meta.system ?? "CATHERINE"}. Browser clients use a statically exported Next.js frontend that calls a clustered Express 5 API under \`${String(arch.meta.apiBase ?? "/api/v1")}\`; the API reaches Oracle only through Mira (\`@paunlagui/mira\`) on two pools, and runs on Windows as a WinSW service.`,
        "",
        "### 1.1 Technology stack",
        "",
        "| Tier | Technology |",
        "| --- | --- |",
        ...Object.entries(stack).map(([k, v]) => `| ${cell(k)} | ${cell(v)} |`),
        "",
        "### 1.2 Design principles",
        "",
        "- **Layered request path** — every call passes the fixed 13-step middleware chain (order is load-bearing), then route-level auth, cache and the single error funnel.",
        "- **Route → Controller → Service → Model** inside each API module; cross-cutting engines live in shared services.",
        "- **Oracle via Mira only** — bind variables everywhere; interactive (`appDb`) and bulk (`appDbBulk`) pools are isolated so exports and purges cannot starve interactive traffic.",
        "- **Clustered runtime** — a primary supervises HTTP workers and owns shared state (rate-limit counters, lockouts, revoked sessions, cache sync) over IPC; schedulers run on the cron leader only.",
        "- **Fail safe** — health/readiness probes, breakers, watchdogs, graceful drain with a forced-exit failsafe, signed backups verified before restore.",
        "",
        "### 1.3 Model conventions",
        "",
        "| Item | Rule |",
        "| --- | --- |",
        ...Object.entries(conv).map(([k, v]) => `| ${cell(k)} | \`${cell(v)}\` |`),
        "",
        viewSection(
            arch,
            2,
            "Static structure: who uses the system, the frontend, the Express edge, the API modules, shared services, Oracle data, external dependencies and the runtime band underneath.",
            "LR",
        ),
        viewSection(
            rt,
            3,
            "Dynamic behaviour of the backend process: what triggers it, the cluster processes, scheduled jobs, guards and limits, shutdown/crash handling, observability and the resources it holds.",
            "LR",
        ),
        "## 4. Machine-readable exports",
        "",
        "- [architecture.map.json](./architecture.map.json) — Architecture map (nodes, edges, flows).",
        "- [runtime.map.json](./runtime.map.json) — Runtime map.",
        "",
        "Same shape the in-app pages offer for download (layout stripped).",
        "",
    ].join("\n");
}

function main(): void {
    const arch = buildSystemMap(architectureModel as never) as unknown as SystemMap;
    const rt = buildSystemMap(runtimeModel as never) as unknown as SystemMap;

    const outDir = path.resolve(import.meta.dir, "..", "..", "docs", "solution-design");
    fs.mkdirSync(outDir, { recursive: true });

    const strip = ({ layout: _layout, ...rest }: SystemMap) => rest;
    fs.writeFileSync(path.join(outDir, "architecture.map.json"), `${JSON.stringify(strip(arch), null, 2)}\n`, "utf8");
    fs.writeFileSync(path.join(outDir, "runtime.map.json"), `${JSON.stringify(strip(rt), null, 2)}\n`, "utf8");
    fs.writeFileSync(path.join(outDir, "CATHERINE-solution-design.md"), document(arch, rt), "utf8");

    process.stdout.write(`Solution design written to ${outDir}\n`);
}

main();
