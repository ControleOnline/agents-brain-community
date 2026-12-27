/**
 * CTO Governance Executor
 * Responsabilidade: Executar tarefas de governança estrutural
 * Prioridade: MÁXIMA (antes de qualquer bug crítico, serviço fora)
 *
 * Tasks elegíveis:
 * - Criar/modificar agentes (agents-mcp)
 * - Ajustar plugins de orquestração
 * - Reconfigurar barreiras humanas
 * - Ajustar janelas de publicação
 * - Revisar e corrigir pipelines
 *
 * Fonte: agents/skills/controleonline/shared-operations-task-governance/SKILL.md
 */

export class CTOGovernanceExecutor {
  constructor(github, project) {
    this.github = github;
    this.project = project;
  }

  /**
   * Governança é máxima prioridade
   * Executa direto sem filas, respeita apenas barrier:in-review e barrier:deploy
   */
  async executeGovernanceTasks() {
    const readyTasks = await this.project.getTasksByColumn('Ready');
    const governanceTasks = readyTasks.filter(t =>
      t.labels.includes('type:governance') ||
      t.repository === 'agents-mcp'
    );

    for (const task of governanceTasks) {
      console.log(`[CTO] Executando governança: ${task.title}`);
      await this.assignToCTO(task);
    }
  }

  /**
   * Barreiras humanas obrigatórias
   * CTO respeita: In Review (validação humana) + Deploy (autorização)
   */
  async respectHumanBarriers(task) {
    if (task.column === 'In Review') {
      console.log('[CTO] Respeitando barreira humana: In Review (validação)');
      return false; // CTO não entra
    }

    if (task.column === 'Deploy') {
      console.log('[CTO] Respeitando barreira humana: Deploy (autorização)');
      return false; // CTO não entra
    }

    return true; // Pode executar
  }

  async assignToCTO(task) {
    await this.github.issues.addAssignees({
      issue_number: task.number,
      assignees: ['paperclip-cto']
    });
  }
}

export default CTOGovernanceExecutor;
