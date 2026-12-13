/**
 * Publication Window: Janela de Publicação
 * Horário: Segundas 08:00 (São Paulo = UTC-3)
 *
 * Permite:
 * - Deploy automático em horário definido
 * - Force-immediate se necessário (CTO)
 * - Integração com DevOps pipeline
 *
 * Fonte: agents/skills/controleonline/shared-github-master-publication/SKILL.md
 */

export class PublicationWindow {
  constructor() {
    // Segundas 08:00 São Paulo
    this.defaultDay = 1; // Monday
    this.defaultHour = 8;
    this.timezone = 'America/Sao_Paulo';
    this.forceImmediate = false;
  }

  /**
   * Verifica se está na janela de publicação
   */
  isPublicationTime(date = new Date()) {
    const spTime = new Intl.DateTimeFormat('pt-BR', {
      timeZone: this.timezone,
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit'
    }).formatToParts(date);

    const day = this.getDayNumber(spTime);
    const hour = parseInt(spTime.find(p => p.type === 'hour').value);

    return day === this.defaultDay && hour >= this.defaultHour;
  }

  /**
   * Permite publicação imediata (bypass da janela)
   * Requer: CTO + label:force-publish
   */
  canForcePublish(task) {
    return this.forceImmediate &&
           task.labels.includes('force-publish') &&
           task.assignees.includes('paperclip-cto');
  }

  /**
   * Agenda publicação para próxima janela
   */
  nextPublicationTime(currentDate = new Date()) {
    const next = new Date(currentDate);

    // Próxima segunda
    const daysUntilMonday = (1 - next.getDay() + 7) % 7 || 7;
    next.setDate(next.getDate() + daysUntilMonday);
    next.setHours(8, 0, 0, 0);

    return next;
  }

  getDayNumber(parts) {
    const dayMap = {
      'segunda': 1,
      'terça': 2,
      'quarta': 3,
      'quinta': 4,
      'sexta': 5,
      'sábado': 6,
      'domingo': 0
    };
    const dayPart = parts.find(p => p.type === 'weekday');
    return dayMap[dayPart?.value.toLowerCase()] ?? -1;
  }
}

export default PublicationWindow;
