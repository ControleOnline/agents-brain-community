import test from "node:test";
import assert from "node:assert/strict";
import { planTransition, parseArgs } from "../scripts/agent-handoff.mjs";

test("hand-on developer Ready -> Working label+coluna", () => {
  const p = planTransition({ action: "hand-on", agent: "developer", currentColumn: "Ready", currentLabels: ["agent:developer"], workingCount: 2 });
  assert.equal(p.ok, true); assert.equal(p.column, "Working");
});
test("hand-on respeita limite Working", () => {
  const p = planTransition({ action: "hand-on", agent: "developer", currentColumn: "Ready", currentLabels: [], workingCount: 5, workingLimit: 5 });
  assert.equal(p.ok, false);
});
test("devops nao faz hand-on", () => {
  assert.equal(planTransition({ action: "hand-on", agent: "devops", currentColumn: "Ready", currentLabels: ["agent:devops"] }).ok, false);
});
test("developer hand-off done -> Ready agent:qa (aguardando nao e Working)", () => {
  const p = planTransition({ action: "hand-off", agent: "developer", result: "done", currentColumn: "Working", currentLabels: ["agent:developer", "agent:design-ux:design-nao-aplicavel"] });
  assert.equal(p.ok, true); assert.equal(p.column, "Ready"); assert.equal(p.nextAgent, "qa");
  assert.ok(p.labelsAdd.includes("agent:developer:done")); assert.ok(p.labelsAdd.includes("agent:qa"));
  assert.ok(p.labelsRemove.includes("agent:developer"));
});
test("qa aprovado -> security; reprovado -> developer limpando downstream", () => {
  const ok = planTransition({ action: "hand-off", agent: "qa", result: "approved", currentColumn: "Working", currentLabels: ["agent:qa", "agent:developer:done"] });
  assert.equal(ok.nextAgent, "security"); assert.ok(ok.labelsAdd.includes("agent:qa:accepted"));
  const no = planTransition({ action: "hand-off", agent: "qa", result: "rejected", currentColumn: "Working", currentLabels: ["agent:qa", "agent:security:accepted"] });
  assert.equal(no.nextAgent, "developer"); assert.ok(no.labelsRemove.includes("agent:security:accepted"));
});
test("security aprovado -> devops Ready", () => {
  const p = planTransition({ action: "hand-off", agent: "security", result: "approved", currentColumn: "Working", currentLabels: ["agent:security"] });
  assert.equal(p.nextAgent, "devops"); assert.equal(p.column, "Ready");
});
test("devops gates completos -> In Review", () => {
  const p = planTransition({ action: "hand-off", agent: "devops", result: "approved", currentColumn: "Working",
    currentLabels: ["agent:devops", "agent:developer:done", "agent:qa:accepted", "agent:security:accepted", "agent:design-ux:design-nao-aplicavel"] });
  assert.equal(p.ok, true); assert.equal(p.column, "In Review");
  assert.ok(p.labelsRemove.includes("agent:devops")); assert.ok(p.labelsAdd.includes("agent:devops:done"));
});
test("devops sem gate nao vai In Review", () => {
  const p = planTransition({ action: "hand-off", agent: "devops", result: "approved", currentColumn: "Working", currentLabels: ["agent:devops", "agent:developer:done"] });
  assert.equal(p.ok, false);
});
test("coluna humana intocavel", () => {
  for (const c of ["Backlog", "Blocked", "In Review", "Deploy"])
    assert.equal(planTransition({ action: "hand-on", agent: "developer", currentColumn: c, currentLabels: [] }).ok, false, c);
});
test("agente divergente da label atual bloqueia", () => {
  assert.equal(planTransition({ action: "hand-off", agent: "qa", result: "approved", currentColumn: "Working", currentLabels: ["agent:security"] }).ok, false);
});
test("parseArgs dry-run padrao", () => {
  const o = parseArgs(["--repo", "ControleOnline/paperclip", "--issue", "203", "--agent", "qa", "--action", "hand-off", "--result", "approved"]);
  assert.equal(o.dryRun, true); assert.equal(o.issue, 203);
});
