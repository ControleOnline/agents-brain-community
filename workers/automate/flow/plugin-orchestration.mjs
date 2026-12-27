/**
 * Plugin Orchestration: Roteamento de Tasks
 *
 * Fluxo:
 * 1. Plugin lê coluna Ready no GitHub Project
 * 2. Se agents-mcp → encaminha para CTO
 * 3. Se outro repo → encaminha para Design/UX
 * 4. Labels de estágio definem agente seguinte
 *
 * Agentes NUNCA criam labels de roteamento
 * Plugin escreve: agent:developer, agent:qa, agent:security, agent:devops
 * Agentes escrevem: agent:X:accepted / agent:X:rejected
 *
 * Fonte: agents/skills/controleonline/shared-github-label-routing/SKILL.md
 */

import { NEXT_STAGE, STAGE_LABELS, resolvePipelineStage } from './label-routing.mjs';

export class PluginOrchestration {
  constructor(github, project) {
    this.github = github;
    this.project = project;
  }

  /**
   * Plugin roteia tasks por repository
   */
  async routeTask(task) {
    if (this.isGovernanceTask(task)) {
      return this.routeToCTO(task);
    }

    if (this.needsDesign(task)) {
      return this.routeToDesignUX(task);
    }

    return this.routeByStageLabel(task);
  }

  isGovernanceTask(task) {
    return task.repository === 'agents-mcp' ||
           task.labels.includes('type:governance');
  }

  needsDesign(task) {
    return task.labels.includes('has:ui') ||
           task.labels.includes('has:screens') ||
           !task.labels.some(l => STAGE_LABELS.developer === l);
  }

  /**
   * Plugin NÃO encaminha para Designer
   * Designer é autônomo: captura sozinho tasks em Ready com label agent:design-ux
   */
  async routeToDesignUX(task) {
    await this.addLabel(task, STAGE_LABELS['design-ux']);
    console.log(`[Plugin] Task ${task.number} → Design/UX`);
  }

  async routeToCTO(task) {
    await this.addLabel(task, 'agent:cto');
    console.log(`[Plugin] Task ${task.number} → CTO (Governança)`);
  }

  /**
   * Plugin roteia por pipeline stage
   * Lógica: se existe decision:accepted do estágio anterior, vai para próximo
   */
  async routeByStageLabel(task) {
    const currentStage = resolvePipelineStage(task.labels);

    if (!currentStage) {
      // Nenhum stage definido ainda - começa em developer
      await this.addLabel(task, STAGE_LABELS.developer);
      return;
    }

    // Espera decision do estágio atual antes de avançar
    const decisionLabel = `${currentStage}:accepted`;
    if (task.labels.includes(decisionLabel)) {
      const nextStage = NEXT_STAGE[this.roleFromLabel(currentStage)]?.accepted;
      if (nextStage) {
        await this.removeLabel(task, currentStage);
        await this.addLabel(task, nextStage);
        console.log(`[Plugin] Task ${task.number}: ${currentStage} → ${nextStage}`);
      }
    }
  }

  roleFromLabel(label) {
    return label.split(':')[1];
  }

  async addLabel(task, label) {
    if (!task.labels.includes(label)) {
      await this.github.issues.addLabels({
        issue_number: task.number,
        labels: [label]
      });
    }
  }

  async removeLabel(task, label) {
    if (task.labels.includes(label)) {
      await this.github.issues.removeLabel({
        issue_number: task.number,
        name: label
      });
    }
  }
}

export default PluginOrchestration;
