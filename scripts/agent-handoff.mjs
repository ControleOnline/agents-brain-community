#!/usr/bin/env node
// Padrao unico de atribuicao de agentes: hand-on / hand-off (labels + coluna juntos).
// Regras (Luiz, 20/12/2026): associada aguardando fica em Ready; so move para
// Working quando o agente realmente inicia. DevOps nao trabalha Ready/Working:
// com gates completos o hand-off dele move para In Review. Producao so na coluna
// Deploy aprovada, domingo de manha (fora deste script). Colunas humanas
// (Backlog, Blocked, In Review, Deploy) sao intocaveis pelos automaticos.
// Uma execucao por issue: --execution-id e obrigatorio para aplicar.
import { execFileSync } from "node:child_process";
import { databaseReviewPending, missingDatabaseGate } from "../workers/automate/flow/database-review.mjs";

export const AGENTS = [
  "sysadmin", "cto", "design-ux", "developer", "dba", "qa", "security",
  "devops", "technical-documenter", "manager",
];
export const HUMAN_COLUMNS = ["Backlog", "Blocked", "In Review", "Deploy"];
export const COLUMNS = ["Backlog", "Ready", "Working", "In Review", "Deploy", "Blocked", "Done"];
export const DESIGN_GATES = [
  "agent:design-ux:prototype-accepted",
  "agent:design-ux:design-nao-aplicavel",
  "agent:design-ux:accepted",
];
export const REQUIRED_GATES = [
  "agent:developer:done", "agent:qa:accepted", "agent:security:accepted",
];
const RESULT_LABEL = {
  developer: { done: "agent:developer:done", approved: "agent:developer:done" },
  dba: { approved: "agent:dba:accepted", rejected: "agent:dba:rejected" },
  qa: { approved: "agent:qa:accepted", rejected: "agent:qa:rejected" },
  security: { approved: "agent:security:accepted", rejected: "agent:security:rejected" },
  "design-ux": { approved: "agent:design-ux:prototype-accepted" },
  devops: { approved: "agent:devops:done", done: "agent:devops:done" },
  "technical-documenter": { done: "agent:technical-documenter:done", approved: "agent:technical-documenter:done" },
};
const DEFAULT_NEXT = {
  "design-ux": "developer", developer: "qa",
  dba: { approved: "qa", rejected: "developer" },
  qa: { approved: "security", rejected: "developer" },
  security: { approved: "devops", rejected: "developer" },
  devops: null, "technical-documenter": null,
};
const stageLabel = (a) => `agent:${a}`;
const isStageLabel = (l) => AGENTS.some((a) => l === stageLabel(a));

export function planTransition(input) {
  const {
    action, agent, result = null, next = undefined,
    currentColumn = "Ready", currentLabels = [],
    workingCount = null, workingLimit = 5, force = false,
  } = input;
  const errors = [];
  const labels = new Set(currentLabels);
  if (!AGENTS.includes(agent)) errors.push(`agente invalido: ${agent}`);
  if (!["hand-on", "hand-off"].includes(action)) errors.push(`acao invalida: ${action}`);
  if (!COLUMNS.includes(currentColumn)) errors.push(`coluna invalida: ${currentColumn}`);
  if (HUMAN_COLUMNS.includes(currentColumn) && !force)
    errors.push(`coluna humana intocavel: ${currentColumn} (use --force so com ordem explicita)`);
  if (errors.length) return { ok: false, errors };

  const add = new Set(), remove = new Set();
  let column = currentColumn, nextAgent = null;

  if (action === "hand-on") {
    if (agent === "devops")
      errors.push("devops nao faz hand-on em Ready/Working; gates completos usam hand-off para In Review");
    if (currentColumn !== "Working" && workingCount !== null && workingCount >= workingLimit)
      errors.push(`limite Working atingido: ${workingCount}/${workingLimit}`);
    if (errors.length) return { ok: false, errors };
    // agent:dba atras do Developer e a pendencia de revisao do banco (#717), nao estagio duplicado.
    for (const l of labels) if (isStageLabel(l) && l !== stageLabel(agent) && !(agent === "developer" && l === "agent:dba")) remove.add(l);
    add.add(stageLabel(agent));
    column = "Working";
    nextAgent = agent;
  } else {
    if (!result) errors.push("hand-off exige --result approved|rejected|done");
    const currentStage = [...labels].filter(isStageLabel);
    if (currentStage.length && !currentStage.includes(stageLabel(agent)) && !force)
      errors.push(`issue esta com ${currentStage.join(",")}, nao com agent:${agent}`);
    const resultLabel = RESULT_LABEL[agent]?.[result];
    if (result && !resultLabel && agent !== "cto" && agent !== "sysadmin" && agent !== "manager")
      errors.push(`resultado invalido para ${agent}: ${result}`);
    if (errors.length) return { ok: false, errors };
    if (resultLabel) add.add(resultLabel);
    // limpa resultado oposto e gates downstream em rejeicao
    if (result === "rejected") {
      remove.add(`agent:${agent}:accepted`);
      if (agent === "qa") { remove.add("agent:security:accepted"); remove.add("agent:devops:done"); }
      if (agent === "security") remove.add("agent:devops:done");
    }
    if (result === "approved") remove.add(`agent:${agent}:rejected`);
    const def = DEFAULT_NEXT[agent];
    nextAgent = next !== undefined ? next
      : (def && typeof def === "object" ? def[result] : def);
    // Mudanca de banco (agents-brain-community#717): o Developer entrega ao DBA, nao ao QA.
    if (agent === "developer" && nextAgent === "qa" && databaseReviewPending(currentLabels)) nextAgent = "dba";
    if (agent === "developer") remove.add("agent:dba:rejected");
    if (nextAgent && !AGENTS.includes(nextAgent)) return { ok: false, errors: [`proximo agente invalido: ${nextAgent}`] };
    remove.add(stageLabel(agent));
    if (agent === "devops") {
      const finalLabels = new Set([...labels, ...add]);
      const missing = REQUIRED_GATES.filter((g) => !finalLabels.has(g));
      if (!DESIGN_GATES.some((g) => finalLabels.has(g))) missing.push("gate design (prototype-accepted|design-nao-aplicavel|accepted)");
      if (missingDatabaseGate([...finalLabels])) missing.push("agent:dba:accepted");
      if (missing.length) return { ok: false, errors: [`gates incompletos para In Review: ${missing.join(", ")}`] };
      column = "In Review";
      nextAgent = null;
    } else if (nextAgent) {
      add.add(stageLabel(nextAgent));
      column = "Ready"; // associada aguardando: Ready; Working so no hand-on do proximo
    } else {
      column = currentColumn;
    }
  }
  for (const l of add) remove.delete(l);
  return {
    ok: true, action, agent, result, nextAgent, column,
    labelsAdd: [...add].filter((l) => !labels.has(l)).sort(),
    labelsRemove: [...remove].filter((l) => labels.has(l)).sort(),
  };
}

export function parseArgs(argv) {
  const out = { dryRun: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const val = () => argv[++i];
    if (a === "--repo") out.repo = val();
    else if (a === "--issue") out.issue = Number(val());
    else if (a === "--agent") out.agent = val();
    else if (a === "--action") out.action = val();
    else if (a === "--result") out.result = val();
    else if (a === "--next") out.next = val() === "none" ? null : argv[i];
    else if (a === "--execution-id") out.executionId = val();
    else if (a === "--comment") out.comment = val();
    else if (a === "--column") out.currentColumn = val();
    else if (a === "--labels") out.currentLabels = val().split(",").filter(Boolean);
    else if (a === "--working-count") out.workingCount = Number(val());
    else if (a === "--working-limit") out.workingLimit = Number(val());
    else if (a === "--project") out.project = Number(val());
    else if (a === "--owner") out.owner = val();
    else if (a === "--apply") out.dryRun = false;
    else if (a === "--dry-run") out.dryRun = true;
    else if (a === "--force") out.force = true;
    else if (a === "--help" || a === "-h") out.help = true;
    else throw new Error(`parametro desconhecido: ${a}`);
  }
  return out;
}

const HELP = `Uso:
  node scripts/agent-handoff.mjs --repo OWNER/REPO --issue N --agent developer --action hand-on [--dry-run]
  node scripts/agent-handoff.mjs --repo OWNER/REPO --issue N --agent qa --action hand-off --result approved [--next security]
  node scripts/agent-handoff.mjs --repo OWNER/REPO --issue N --agent devops --action hand-off --result approved
Opcoes: --apply (sem isso e dry-run), --execution-id ID (obrigatorio com --apply),
  --comment TEXTO, --project N (padrao 1), --owner ORG, --force (so ordem explicita).
Offline/dry-run puro: --column Ready --labels agent:qa,agent:developer:done`;

function gh(args) {
  const bin = process.env.GH_BIN || "gh";
  return execFileSync(bin, args, { encoding: "utf8" }).trim();
}
function ghJson(args) { return JSON.parse(gh(args) || "null"); }

function fetchState({ repo, issue, owner, project }) {
  const issueData = ghJson(["issue", "view", String(issue), "--repo", repo, "--json", "labels,state,url"]);
  if (issueData.state !== "OPEN") throw new Error(`issue nao esta OPEN: ${issueData.state}`);
  const items = ghJson(["project", "item-list", String(project), "--owner", owner, "--limit", "500", "--format", "json"]);
  const item = (items.items || []).find((it) =>
    it.content?.repository === repo.split("/")[1] && it.content?.number === issue);
  if (!item) throw new Error(`issue ${repo}#${issue} nao esta no Project ${project}`);
  return {
    labels: (issueData.labels || []).map((l) => l.name),
    column: item.status, itemId: item.id,
    workingCount: (items.items || []).filter((it) => it.status === "Working").length,
  };
}

function applyPlan({ repo, issue, owner, project, itemId, plan, executionId, comment }) {
  if (plan.labelsAdd.length || plan.labelsRemove.length) {
    const args = ["issue", "edit", String(issue), "--repo", repo];
    for (const l of plan.labelsAdd) args.push("--add-label", l);
    for (const l of plan.labelsRemove) args.push("--remove-label", l);
    gh(args);
  }
  const fields = ghJson(["project", "field-list", String(project), "--owner", owner, "--format", "json"]);
  const status = (fields.fields || []).find((f) => f.name === "Status");
  const option = status?.options?.find((o) => o.name === plan.column);
  if (!status || !option) throw new Error(`coluna nao encontrada no Project: ${plan.column}`);
  const proj = ghJson(["project", "view", String(project), "--owner", owner, "--format", "json"]);
  gh(["project", "item-edit", "--id", itemId, "--project-id", proj.id,
      "--field-id", status.id, "--single-select-option-id", option.id]);
  const body = comment || `[agent-handoff] ${plan.action} agent:${plan.agent}` +
    (plan.result ? ` result=${plan.result}` : "") +
    (plan.nextAgent ? ` next=agent:${plan.nextAgent}` : "") +
    ` column=${plan.column} execution=${executionId}`;
  gh(["issue", "comment", String(issue), "--repo", repo, "--body", body]);
}

export function main(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv);
  if (opts.help) { console.log(HELP); return 0; }
  if (!opts.agent || !opts.action) throw new Error("--agent e --action sao obrigatorios\n" + HELP);
  let state = null;
  if (opts.currentColumn === undefined) {
    if (!opts.repo || !opts.issue) throw new Error("--repo e --issue sao obrigatorios (ou --column/--labels para dry-run offline)");
    opts.owner = opts.owner || opts.repo.split("/")[0];
    opts.project = opts.project || 1;
    state = fetchState(opts);
    opts.currentColumn = state.column;
    opts.currentLabels = state.labels;
    if (opts.workingCount === undefined) opts.workingCount = state.workingCount;
  }
  const plan = planTransition(opts);
  const out = { repo: opts.repo || null, issue: opts.issue || null,
    executionId: opts.executionId || null, dryRun: opts.dryRun, ...plan };
  console.log(JSON.stringify(out, null, 2));
  if (!plan.ok) return 2;
  if (opts.dryRun) return 0;
  if (!opts.executionId) throw new Error("--execution-id obrigatorio com --apply (uma execucao por issue)");
  if (!state) throw new Error("--apply exige leitura real do GitHub (sem --column offline)");
  applyPlan({ ...opts, itemId: state.itemId, plan });
  console.log(JSON.stringify({ applied: true, column: plan.column }));
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try { process.exit(main()); }
  catch (e) { console.error(JSON.stringify({ ok: false, error: String(e.message || e) })); process.exit(1); }
}
