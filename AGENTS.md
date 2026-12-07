# AGENTS.md — Development Guidelines

## 1. Objetivo

Desenvolver um sistema de e-commerce baseado em microsserviços e arquitetura orientada a eventos (Event-Driven Architecture).

O projeto utiliza:

- Node.js
- TypeScript
- NestJS
- PostgreSQL
- TypeORM
- RabbitMQ
- Docker e Docker Compose
- pnpm Workspaces
- Jest

O foco principal é implementar corretamente comunicação assíncrona, processamento de mensagens, consistência eventual, idempotência, tolerância a falhas e escalabilidade.

Leia também o `README.md`, que contém a documentação funcional e arquitetural do projeto.

## 2. Arquitetura

O projeto deverá utilizar monorepo com a seguinte estrutura:

```text
ecommerce-microservices/
├── apps/
│   ├── api-gateway/
│   ├── order-service/
│   ├── payment-service/
│   ├── inventory-service/
│   └── notification-service/
│
├── packages/
│   ├── contracts/
│   ├── messaging/
│   └── shared/
│
├── infrastructure/
│   ├── docker/
│   ├── rabbitmq/
│   └── monitoring/
│
├── docs/
├── README.md
├── AGENTS.md
├── package.json
└── pnpm-workspace.yaml
```

Criar os diretórios progressivamente, conforme a necessidade de implementação.

### Responsabilidades

- **API Gateway:** entrada HTTP e encaminhamento de requisições.
- **Order Service:** gerenciamento de pedidos e seus estados.
- **Payment Service:** processamento e simulação de pagamentos.
- **Inventory Service:** gerenciamento e reserva de estoque.
- **Notification Service:** processamento de notificações.

Cada microsserviço deverá possuir regras de negócio, módulos, configurações, testes e persistência independentes.

### Database per Service

Cada serviço será proprietário de seu banco PostgreSQL:

- `order_db`
- `payment_db`
- `inventory_db`
- `notification_db`, se necessário.

Não permitir acesso direto ao banco de outro serviço, compartilhamento de tabelas ou dependência de entidades TypeORM externas.

Uma mesma instância PostgreSQL poderá hospedar os bancos durante o desenvolvimento local.

## 3. Padrões de desenvolvimento

Utilizar NestJS com TypeScript strict.

Organizar os módulos separando responsabilidades:

- **Domain:** regras de negócio e entidades.
- **Application:** casos de uso.
- **Infrastructure:** banco de dados, mensageria e integrações.
- **Presentation:** controllers, DTOs e interfaces HTTP.

Regras:

- Utilizar injeção de dependência.
- Manter controllers enxutos.
- Evitar services excessivamente grandes.
- Utilizar DTOs e validação de entrada.
- Evitar duplicação de código.
- Evitar abstrações desnecessárias.
- Não utilizar `any` ou ignorar erros de tipagem.
- Não implementar Clean Architecture de maneira dogmática.

Priorizar código simples, organizado, testável e de fácil manutenção.

## 4. Comunicação entre serviços

Utilizar comunicação híbrida:

**HTTP/REST:**
- Comunicação externa com o API Gateway.
- Consultas e operações que realmente necessitam de resposta síncrona.

**RabbitMQ:**
- Comunicação assíncrona.
- Publicação e consumo de eventos.
- Processamento independente entre microsserviços.

Não encadear chamadas HTTP para executar o fluxo principal de processamento de pedidos.

### Contratos de eventos

Todos os eventos deverão utilizar um envelope padronizado:

```typescript
interface EventEnvelope<T> {
  eventId: string;
  eventType: string;
  eventVersion: number;
  occurredAt: string;
  correlationId: string;
  source: string;
  data: T;
}
```

O pacote `packages/contracts` deverá armazenar os tipos, schemas e versões dos eventos.

Eventos representam fatos que já aconteceram.

Exemplos:

```text
order.created
payment.approved
payment.rejected
inventory.reserved
inventory.rejected
```

Não compartilhar entidades de domínio entre os serviços.

## 5. RabbitMQ e mensageria

Utilizar inicialmente:

- Exchange do tipo `topic`.
- Exchange principal: `ecommerce.events`.
- Filas independentes para cada consumidor.
- Routing keys explícitas.
- Mensagens persistentes.
- Filas duráveis.
- Acknowledgements manuais.

Implementar publicação e consumo através do pacote `packages/messaging`.

Os produtores deverão utilizar publisher confirms quando implementados.

Os consumidores deverão confirmar mensagens somente após concluir com segurança o processamento e a persistência necessária.

### Confiabilidade

Implementar progressivamente:

**ACK/NACK:** confirmação ou rejeição de mensagens.

**Retry:** retentativas controladas para falhas temporárias, com limite de tentativas e backoff.

**DLQ:** encaminhamento de mensagens que não puderam ser processadas.

**Idempotência:** impedir que mensagens duplicadas provoquem efeitos de negócio repetidos, utilizando `eventId` e persistência no PostgreSQL.

Não utilizar requeue imediato e ilimitado.

## 6. Banco de dados e concorrência

Utilizar TypeORM e PostgreSQL.

Cada serviço deverá possuir suas próprias migrations e transações locais.

O Inventory Service deverá garantir que reservas concorrentes não ultrapassem o estoque disponível.

Utilizar mecanismos apropriados de concorrência, como:

- Transações.
- Locks.
- Atualizações condicionais.
- Constraints.
- Índices.

Não manter transações abertas enquanto aguarda comunicação com RabbitMQ.

### Outbox Pattern

Implementar em fase específica.

O registro da alteração de negócio e do evento deverá acontecer na mesma transação PostgreSQL.

Um publisher independente será responsável por publicar os eventos pendentes no RabbitMQ.

Considerar possíveis publicações duplicadas e manter consumidores idempotentes.

## 7. Regras de negócio

O Order Service controla o ciclo de vida dos pedidos.

Estados previstos:

```text
PENDING
PROCESSING
CONFIRMED
CANCELLED
FAILED
```

Um pedido somente poderá ser confirmado quando:

- O pagamento estiver aprovado.
- O estoque estiver reservado.

Considerar eventos duplicados e fora de ordem.

O fluxo deverá prever compensações. Por exemplo, se o pagamento for aprovado e o estoque não puder ser reservado, deverá existir uma operação de cancelamento ou estorno, inicialmente simulada.

A orquestração será baseada em uma Saga por coreografia.

## 8. Segurança e configuração

- Não versionar arquivos `.env`.
- Utilizar `.env.example`.
- Não armazenar credenciais diretamente no código.
- Validar entradas HTTP e mensagens recebidas.
- Não expor dados sensíveis nos logs.
- Utilizar configurações específicas por ambiente.
- Não utilizar credenciais locais em produção.

O Docker Compose deverá configurar PostgreSQL, RabbitMQ e RabbitMQ Management, com volumes persistentes e healthchecks.

## 9. Testes e qualidade

Utilizar Jest.

Implementar:

**Testes unitários:**
- Regras de negócio.
- Casos de uso.
- Validações.
- Transições de estados.

**Testes de integração:**
- TypeORM e PostgreSQL.
- RabbitMQ.
- Publicação e consumo.
- Idempotência.
- Transações.

**Testes end-to-end:**
- Criação e processamento de pedidos.
- Aprovação e rejeição de pagamentos.
- Reserva e rejeição de estoque.
- Fluxos completos de eventos.

Testar também mensagens duplicadas, falhas temporárias, indisponibilidade de serviços e concorrência.

Não considerar funcionalidades concluídas sem executar os testes pertinentes.

## 10. Logs e observabilidade

Utilizar logs estruturados, incluindo quando aplicável:

- Serviço.
- Timestamp.
- CorrelationId.
- EventId.
- Tipo de evento.
- Identificador do pedido.
- Informações do erro.

Não utilizar `console.log` como mecanismo definitivo de logging.

Na fase de observabilidade, implementar:

- OpenTelemetry.
- Distributed Tracing.
- Prometheus.
- Grafana.

## 11. Estratégia de desenvolvimento

Seguir rigorosamente o roadmap do README:

1. Fundação: monorepo, NestJS, Docker, PostgreSQL e RabbitMQ.
2. Microsserviços: Gateway, Order, Payment e Inventory.
3. Mensageria: contratos, exchanges, filas, produtores e consumidores.
4. Fluxo completo: pagamentos, estoque e notificações.
5. Resiliência: ACK/NACK, retry, DLQ e idempotência.
6. Consistência: Outbox Pattern e controle de concorrência.
7. Escalabilidade: múltiplos consumidores e testes de carga.
8. Observabilidade: OpenTelemetry, Prometheus e Grafana.

Não avançar de fase sem validar a anterior.

Não implementar toda a arquitetura de uma vez.

## 12. Como trabalhar

Antes de qualquer implementação:

1. Ler o README.md e este AGENTS.md.
2. Analisar a estrutura existente.
3. Identificar a fase atual.
4. Verificar os módulos e dependências envolvidos.
5. Apresentar um planejamento breve.
6. Implementar somente o escopo solicitado.

Durante o desenvolvimento:

- Preservar implementações existentes.
- Trabalhar em mudanças pequenas e coesas.
- Criar testes junto com as funcionalidades.
- Atualizar a documentação quando necessário.
- Executar verificações de tipagem, build e testes.

Ao concluir uma tarefa, apresentar:

- Resumo das implementações.
- Arquivos criados e modificados.
- Decisões técnicas relevantes.
- Testes executados e resultados.
- Pendências identificadas.

Nunca afirmar que algo foi testado sem executar os testes.

## 13. Restrições

- Não realizar commits automaticamente.
- Não realizar push ou merge.
- Não alterar a branch principal.
- Não excluir arquivos importantes sem autorização.
- Não executar operações destrutivas sem necessidade e confirmação.
- Não adicionar tecnologias fora do escopo sem justificativa.

## 14. Diretriz final

O objetivo é construir um sistema distribuído funcional, confiável e didático.

Priorizar qualidade, simplicidade e compreensão dos conceitos arquiteturais.

Sempre que tomar uma decisão técnica relevante, explicar brevemente o problema resolvido, a abordagem escolhida e suas consequências.

Não implementar funcionalidades apenas para aumentar a complexidade do projeto.