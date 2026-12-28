# Instalação de servidores novos (SysAdmin)

Padrão canônico para criar e instalar qualquer servidor novo do ecossistema. Quem executa é o `Sysadmin`, ou o `CTO` agindo como Sysadmin, sempre seguindo esta skill. Os nomes concretos (provedor, contas, gateway e destino de cada sistema) ficam em `config/ecosystem.config.resolved.json` → `infrastructure`; este texto cita só as chaves.

## Regras invariáveis

1. **Só SSH aberto.** O servidor nasce com todas as portas de entrada fechadas, exceto a 22, tanto no firewall do provedor (security list/grupo) quanto no host (`ufw`/`nftables`). Uma porta de serviço (80/443 etc.) só abre quando o papel do host exigir, com o motivo registrado na task.
2. **SSH só pelo gateway.** O SSH de todo servidor aceita conexões somente do IP do gateway (`infrastructure.ssh_gateway`). Quem acessa um servidor passa sempre pelo gateway (`ssh -J <gateway> <host>` / `ProxyJump`). A exceção é o próprio gateway.
3. **Gateway mínimo.** O gateway só roda SSH: autenticação apenas por chave, `PermitRootLogin no`, `PasswordAuthentication no`, fail2ban ou equivalente, atualizações automáticas de segurança e nenhum outro serviço exposto.
4. **Chaves, nunca senhas.** Só entram chaves públicas registradas na fonte operacional de credenciais. Chave privada não trafega por chat, issue, relatório ou download em máquina pessoal.
5. **Custo.** Use apenas recursos dentro do limite gratuito ou do orçamento em `infrastructure.budget`, com alerta de orçamento configurado antes da primeira VM.

## Exceções registradas pelo dono

Exceção só vale quando o dono decide e ela fica registrada aqui, com a issue de origem. Fora desta lista, as regras acima valem sem exceção.

| Exceção | Regra afetada | Decisão | Origem |
| --- | --- | --- | --- |
| A chave do Muse (cliente de automação do dono) entra no gateway pelo usuário `kim`, que tem sudo. Não há usuário `muse` separado no gateway. | 2 e 3 (acesso pelo gateway com usuário do papel) | Dono, 25/12 e 26/12/2026: manter no `kim`, não migrar e não cobrar de novo | agents-brain-community#469, #637 |

## Passo a passo

### 0. Preparação
- [ ] Confirmar na task o papel do host (gateway, orquestrador, API, worker...) e o destino em `infrastructure.targets`.
- [ ] Confirmar o acesso de API ao provedor com a chave do gate e sem segredo exposto.
- [ ] Criar ou confirmar o alerta de orçamento.

### 1. Rede
- [ ] Criar a rede privada (VCN/VPC) e uma subnet pública só para hosts que precisam de IP público.
- [ ] Security list do host comum: entrada só TCP 22 com origem no IP do gateway (`/32`), mais ICMP de fragmentação. Saída liberada.
- [ ] Security list do gateway: entrada só TCP 22 (origem conforme `infrastructure.ssh_gateway.allowed_sources`).

### 2. VM
- [ ] Criar a VM com a imagem mínima LTS do papel (shape e região conforme `infrastructure.targets`). Sem capacidade: tentar de novo com intervalo, registrando cada tentativa.
- [ ] Injetar só a chave pública de administração.
- [ ] Dar nomes claros: VM, rede e unit systemd dizem o que fazem.

### 3. Host
- [ ] Atualizar o sistema e habilitar atualizações automáticas de segurança.
- [ ] SSH: `PasswordAuthentication no`, `PermitRootLogin no` e `AllowUsers` só com os usuários do papel.
- [ ] Firewall do host espelhando a security list (só 22, só a partir do gateway).
- [ ] fail2ban (ou equivalente) e relógio NTP.
- [ ] Usuário de serviço sem senha e sem shell interativo para cada sistema.

### 4. Acesso
- [ ] Registrar host, IP, papel e usuário na fonte operacional de credenciais (sem segredo no texto).
- [ ] Testar `ssh -J <gateway> <host>`.
- [ ] Testar que o SSH direto, sem passar pelo gateway, é recusado.

### 5. Evidência
- [ ] Anexar à task o inventário sanitizado: provedor, região, shape, IP, portas abertas (lista do provedor e do host), resultado dos testes de acesso e alerta de orçamento.
- [ ] Atualizar o checklist de servidores (`by-role-sysadmin-checklist-server`) com o host novo.

### 6. Confirmação no monitor
- [ ] Cada nome criado ou alterado (host, API, fronts, WebSocket) é alvo do monitor (`naming.services.monitor`) e está respondendo nele; nome ausente é cadastrado na fonte que o monitor lê e conferido no ciclo seguinte.
- [ ] Registrar na task os nomes, o estado no monitor e o horário da checagem. Sem isso a instalação não está concluída (regra completa em `agents/roles/sysadmin/agent.md`, seção **Confirmacao no monitor depois de cada instalacao**).

## Relacionado

- `agents/skills/controleonline/by-role-sysadmin-checklist-server/SKILL.md`
- `agents/skills/controleonline/shared-security-operational-security-guardrails/SKILL.md`
