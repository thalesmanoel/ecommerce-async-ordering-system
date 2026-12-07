# E-commerce | Sistema de processamento de pedidos assíncronos

Sistema de e-commerce desenvolvido com arquitetura de microsserviços e arquitetura orientada a eventos (Event-Driven Architecture), utilizando Node.js, TypeScript, NestJS, PostgreSQL e RabbitMQ.

O projeto tem como objetivo implementar, na prática, conceitos de sistemas distribuídos, comunicação assíncrona, processamento de mensagens, consistência eventual, tolerância a falhas e escalabilidade.

Mais do que desenvolver um e-commerce funcional, o foco é construir uma arquitetura próxima dos cenários encontrados em aplicações backend de médio e grande porte.

---

## 1. Visão geral

O sistema simula uma plataforma de comércio eletrônico na qual clientes podem consultar produtos, criar pedidos e acompanhar seu processamento.

A partir da criação de um pedido, diferentes microsserviços executam tarefas independentes e se comunicam por meio de eventos publicados no RabbitMQ.

### Principais funcionalidades

- Cadastro e consulta de produtos.
- Cadastro e consulta de clientes.
- Criação e acompanhamento de pedidos.
- Processamento simulado de pagamentos.
- Controle e reserva de estoque.
- Notificações sobre alterações no pedido.
- Comunicação assíncrona entre microsserviços.
- Processamento de eventos com RabbitMQ.
- Tratamento de falhas, retentativas e mensagens não processadas.
- Controle de duplicidade de mensagens.
- Monitoramento e observabilidade dos serviços.

### Objetivos técnicos

O projeto busca proporcionar experiência prática com:

- Microservices Architecture.
- Event-Driven Architecture (EDA).
- Message Broker.
- Asynchronous Communication.
- Publish/Subscribe.
- Database per Service.
- Eventual Consistency.
- Idempotency.
- Retry Mechanisms.
- Dead Letter Queue (DLQ).
- Transaction Management.
- Outbox Pattern.
- Distributed Tracing.
- Horizontal Scaling.
- Fault Tolerance.

---

## 2. Stack tecnológica

| Tecnologia | Finalidade |
|---|---|
| Node.js | Runtime do backend |
| TypeScript | Linguagem principal |
| NestJS | Framework dos microsserviços |
| PostgreSQL | Banco de dados relacional |
| TypeORM | Acesso e gerenciamento dos dados |
| RabbitMQ | Message Broker |
| AMQP | Protocolo de comunicação com RabbitMQ |
| Docker | Containerização |
| Docker Compose | Orquestração do ambiente local |
| pnpm | Gerenciamento de dependências e monorepo |
| Jest | Testes automatizados |
| Swagger / OpenAPI | Documentação das APIs |
| OpenTelemetry | Instrumentação e rastreamento |
| Prometheus | Coleta de métricas |
| Grafana | Visualização e monitoramento |

As ferramentas de observabilidade e alguns mecanismos avançados serão adicionados progressivamente.

---

## 3. Arquitetura

O projeto utiliza uma arquitetura de microsserviços combinada com arquitetura orientada a eventos.

Cada microsserviço possui uma responsabilidade específica, regras de negócio próprias e persistência independente.

A comunicação será híbrida:

- HTTP/REST para comunicação síncrona, principalmente entre cliente e API Gateway.
- RabbitMQ para comunicação assíncrona entre serviços.

### 3.1. Visão arquitetural

```text
                         CLIENT
                            |
                            | HTTP/REST
                            v
                    +---------------+
                    |  API GATEWAY  |
                    +-------+-------+
                            |
                            v
                    +---------------+
                    | ORDER SERVICE|
                    +-------+-------+
                            |
                            | order.created
                            v
                    +---------------+
                    |    RABBITMQ   |
                    +-------+-------+
                            |
              +-------------+-------------+
              |             |             |
              v             v             v
        +-----------+ +-----------+ +-------------+
        |  PAYMENT  | | INVENTORY | | NOTIFICATION|
        |  SERVICE  | |  SERVICE  | |   SERVICE   |
        +-----+-----+ +-----+-----+ +-------------+
              |             |
              |             |
              v             v
        +-----------+ +-----------+
        | payment_db| |inventory_db|
        +-----------+ +-----------+

              ORDER SERVICE
                    |
                    v
                order_db
```

Os serviços também podem publicar eventos de domínio que serão consumidos por outros serviços.

O fluxo não representa uma cadeia fixa de chamadas. Cada serviço consome os eventos de acordo com sua responsabilidade.

### 3.2. API Gateway

Responsável por fornecer um ponto de entrada HTTP para o sistema.

Responsabilidades:

- Receber requisições externas.
- Encaminhar requisições aos serviços correspondentes.
- Centralizar configurações de acesso.
- Expor documentação da API.
- Padronizar respostas HTTP.
- Propagar identificadores de correlação.

O Gateway não deve conter regras de negócio dos serviços.

### 3.3. Order Service

Responsável pelo gerenciamento de pedidos.

Responsabilidades:

- Criar pedidos.
- Consultar pedidos.
- Gerenciar os itens de cada pedido.
- Calcular o valor total.
- Controlar o estado do pedido.
- Publicar eventos relacionados aos pedidos.
- Consumir eventos de pagamento e estoque.

Eventos publicados:

- `order.created`
- `order.confirmed`
- `order.cancelled`

Eventos consumidos:

- `payment.approved`
- `payment.rejected`
- `inventory.reserved`
- `inventory.rejected`

Banco de dados: `order_db`.

### 3.4. Payment Service

Responsável pelo processamento de pagamentos.

Responsabilidades:

- Consumir eventos de pedidos criados.
- Registrar operações de pagamento.
- Simular aprovação ou rejeição de pagamentos.
- Garantir que um mesmo pedido não seja processado duas vezes.
- Publicar resultados do processamento.

Eventos consumidos:

- `order.created`

Eventos publicados:

- `payment.approved`
- `payment.rejected`

Banco de dados: `payment_db`.

Inicialmente, o processamento será simulado, sem integração com gateways financeiros externos.

### 3.5. Inventory Service

Responsável pelo gerenciamento de estoque.

Responsabilidades:

- Cadastrar e consultar produtos.
- Gerenciar quantidades disponíveis.
- Validar disponibilidade dos produtos.
- Reservar estoque para pedidos.
- Impedir reservas acima da quantidade disponível.
- Registrar movimentações de estoque.
- Publicar resultados das reservas.

Eventos consumidos:

- `order.created`

Eventos publicados:

- `inventory.reserved`
- `inventory.rejected`

Banco de dados: `inventory_db`.

O serviço deverá utilizar transações e mecanismos de controle de concorrência para impedir condições de corrida (race conditions).

### 3.6. Notification Service

Responsável por receber eventos relevantes e gerar notificações.

Responsabilidades:

- Consumir eventos de pagamento.
- Consumir eventos de confirmação e cancelamento de pedidos.
- Gerar notificações.
- Registrar notificações processadas, quando necessário.
- Permitir futura integração com provedores externos.

Eventos consumidos:

- `payment.approved`
- `payment.rejected`
- `order.confirmed`
- `order.cancelled`

Inicialmente, as notificações serão simuladas, sem dependência de provedores externos.

---

## 4. Comunicação orientada a eventos

O RabbitMQ será utilizado como infraestrutura de comunicação assíncrona.

Os serviços não devem depender de chamadas HTTP diretas para executar o fluxo principal de processamento de pedidos.

### 4.1. Fluxo de criação de pedido

1. O cliente envia uma requisição para criar um pedido.
2. O API Gateway encaminha a requisição ao Order Service.
3. O Order Service valida os dados e persiste o pedido com status `PENDING`.
4. O Order Service publica o evento `order.created`.
5. O RabbitMQ encaminha o evento para as filas dos consumidores interessados.
6. Payment Service processa o pagamento.
7. Inventory Service verifica e reserva o estoque.
8. Os serviços publicam os respectivos resultados.
9. Order Service consome os resultados.
10. O pedido é confirmado ou cancelado conforme as regras de negócio.

### 4.2. Exemplo de evento

Todos os eventos deverão utilizar um envelope padronizado.

```json
{
  "eventId": "uuid",
  "eventType": "order.created",
  "eventVersion": 1,
  "occurredAt": "2026-12-05T12:00:00.000Z",
  "correlationId": "uuid",
  "source": "order-service",
  "data": {
    "orderId": "uuid",
    "customerId": "uuid",
    "totalAmount": 250.00,
    "items": [
      {
        "productId": "uuid",
        "quantity": 2,
        "unitPrice": 125.00
      }
    ]
  }
}
```

Os contratos dos eventos deverão ser versionados e compartilhados por meio de um pacote específico.

### 4.3. Exchanges e filas

O projeto utilizará inicialmente exchanges do tipo `topic`.

Exchange principal:

`ecommerce.events`

Exemplos de routing keys:

```text
order.created
order.confirmed
order.cancelled

payment.approved
payment.rejected

inventory.reserved
inventory.rejected
```

Filas principais:

| Fila | Eventos consumidos |
|---|---|
| `payment.queue` | `order.created` |
| `inventory.queue` | `order.created` |
| `notification.queue` | Eventos de notificação |
| `order.queue` | Eventos de pagamento e estoque |

Cada consumidor que precisa receber um mesmo evento deverá possuir sua própria fila. Isso garante que os consumidores recebam cópias independentes da mensagem, em vez de disputar a mesma mensagem.

A topologia deverá ser declarada e configurada pelos próprios serviços ou por um módulo de infraestrutura dedicado.

---

## 5. Estados do pedido

O pedido terá um ciclo de vida controlado pelo Order Service.

Estados iniciais:

| Status | Descrição |
|---|---|
| `PENDING` | Pedido criado, aguardando processamento |
| `PROCESSING` | Processamento de pagamento e estoque em andamento |
| `CONFIRMED` | Pagamento aprovado e estoque reservado |
| `CANCELLED` | Pedido cancelado |
| `FAILED` | Falha definitiva no processamento |

A confirmação dependerá dos resultados dos serviços de pagamento e estoque.

O Order Service deverá controlar quais resultados já foram recebidos, evitando confirmar um pedido prematuramente.

---

## 6. Banco de dados e persistência

O projeto seguirá o padrão Database per Service.

Cada microsserviço será proprietário de seus dados.

```text
PostgreSQL
    |
    +-- order_db
    |
    +-- payment_db
    |
    +-- inventory_db
    |
    +-- notification_db (se necessário)
```

Inicialmente, todas as bases poderão utilizar a mesma instância PostgreSQL em Docker, mas deverão ser bancos independentes.

Regras:

- Um serviço não acessa diretamente as tabelas de outro.
- Não existem transações distribuídas entre os bancos.
- Cada serviço controla suas próprias migrations.
- O compartilhamento de informações ocorre por contratos e eventos.
- As operações locais devem utilizar transações quando necessário.

O TypeORM será utilizado como ORM, com entidades, migrations e transações locais independentes por serviço.

---

## 7. Confiabilidade e tolerância a falhas

A arquitetura deverá evoluir para suportar falhas de processamento sem perda silenciosa de mensagens.

### 7.1. Acknowledgements

Os consumidores deverão utilizar acknowledgements manuais.

- `ACK`: mensagem processada com sucesso.
- `NACK`: mensagem não processada.
- `REQUEUE`: solicitação de reprocessamento, quando aplicável.

O ACK deverá ocorrer somente depois da conclusão da operação e da persistência necessária.

### 7.2. Retry

Mensagens que apresentarem falhas temporárias deverão poder ser reprocessadas.

Será implementada uma estratégia de retentativas com quantidade máxima definida e intervalos de espera progressivos.

Não utilizar requeue imediato e ilimitado, pois isso pode provocar loops de processamento.

### 7.3. Dead Letter Queue

Mensagens que ultrapassarem o limite de tentativas ou apresentarem falhas não recuperáveis deverão ser encaminhadas para uma Dead Letter Queue.

Exemplos:

```text
payment.queue
      |
      v
Payment Consumer
      |
      +-- Sucesso --> ACK
      |
      +-- Falha temporária --> Retry
      |
      +-- Falha definitiva --> DLQ
```

A DLQ permitirá investigar mensagens que não puderam ser processadas.

### 7.4. Idempotência

Os consumidores deverão ser idempotentes.

O recebimento repetido de um mesmo evento não poderá gerar efeitos duplicados.

Será utilizada uma tabela de controle de eventos processados, identificados por `eventId`.

A verificação e o registro do evento processado deverão ocorrer na mesma transação que realiza a alteração de negócio, sempre que aplicável.

### 7.5. Outbox Pattern

Em uma etapa posterior, será implementado o Transactional Outbox Pattern.

O objetivo é evitar inconsistências entre a persistência no PostgreSQL e a publicação no RabbitMQ.

Exemplo:

```text
BEGIN TRANSACTION

INSERT INTO orders

INSERT INTO outbox_events

COMMIT
```

Um processo independente será responsável por publicar os eventos pendentes no RabbitMQ.

O publisher deverá lidar com falhas e publicação duplicada, e os consumidores deverão continuar sendo idempotentes.

---

## 8. Estrutura do repositório

O projeto será organizado como monorepo utilizando pnpm workspaces.

```text
ecommerce-microservices/
|
+-- apps/
|   |
|   +-- api-gateway/
|   |
|   +-- order-service/
|   |
|   +-- payment-service/
|   |
|   +-- inventory-service/
|   |
|   +-- notification-service/
|
+-- packages/
|   |
|   +-- contracts/
|   |
|   +-- messaging/
|   |
|   +-- shared/
|
+-- infrastructure/
|   |
|   +-- docker/
|   |   +-- docker-compose.yml
|   |
|   +-- rabbitmq/
|   |
|   +-- monitoring/
|
+-- docs/
|
+-- .env.example
+-- .gitignore
+-- package.json
+-- pnpm-workspace.yaml
+-- tsconfig.base.json
+-- README.md
+-- AGENTS.md
```

### Responsabilidade dos diretórios

**apps/**

Contém as aplicações independentes.

**packages/contracts/**

Contém os contratos compartilhados de eventos, tipos e schemas de validação.

Não deve conter regras de negócio específicas dos serviços.

**packages/messaging/**

Contém abstrações reutilizáveis para conexão, publicação, consumo e configuração do RabbitMQ.

**packages/shared/**

Contém utilitários técnicos realmente compartilháveis, sem centralizar a lógica de domínio.

**infrastructure/**

Contém configurações de infraestrutura e ferramentas de execução local.

**docs/**

Contém documentação complementar, decisões arquiteturais e diagramas.

---

## 9. Como executar o projeto

### Pré-requisitos

Instale:

- Node.js em versão LTS compatível com a versão do NestJS escolhida.
- pnpm.
- Docker.
- Docker Compose.
- Git.

### 9.1. Clonar o repositório

```bash
git clone <REPOSITORY_URL>

cd ecommerce-microservices
```

### 9.2. Instalar dependências

```bash
pnpm install
```

### 9.3. Configurar variáveis de ambiente

Copie o arquivo de exemplo:

```bash
cp .env.example .env
```

No Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure as variáveis necessárias para PostgreSQL, RabbitMQ e aplicações.

Exemplo:

```env
NODE_ENV=development

POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_HOST=localhost
POSTGRES_PORT=5432

RABBITMQ_USER=guest
RABBITMQ_PASSWORD=guest
RABBITMQ_HOST=localhost
RABBITMQ_PORT=5672

RABBITMQ_MANAGEMENT_PORT=15672
```

As credenciais acima são exclusivamente para desenvolvimento local.

Cada serviço deverá possuir suas próprias variáveis de conexão com o banco de dados correspondente.

### 9.4. Iniciar a infraestrutura

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

A infraestrutura inicial deverá conter:

- PostgreSQL.
- RabbitMQ.
- RabbitMQ Management.

### 9.5. Executar migrations

Cada microsserviço deverá executar suas próprias migrations.

Os comandos definitivos serão definidos nos scripts de cada aplicação.

Exemplo:

```bash
pnpm --filter order-service db:migrate
pnpm --filter payment-service db:migrate
pnpm --filter inventory-service db:migrate
```

### 9.6. Executar aplicações

Em desenvolvimento, os serviços poderão ser executados individualmente:

```bash
pnpm --filter api-gateway dev
pnpm --filter order-service dev
pnpm --filter payment-service dev
pnpm --filter inventory-service dev
pnpm --filter notification-service dev
```

Também deverá existir uma maneira de iniciar todos os serviços em paralelo por meio de um script raiz.

### 9.7. Acessar RabbitMQ Management

Após iniciar os containers:

```text
http://localhost:15672
```

Credenciais padrão do ambiente local:

```text
Username: guest
Password: guest
```

A interface permite acompanhar:

- Exchanges.
- Queues.
- Bindings.
- Mensagens disponíveis.
- Mensagens não confirmadas.
- Consumers conectados.
- Taxa de publicação e consumo.

### 9.8. API Gateway

O Gateway possui uma base HTTP executável em `apps/api-gateway`. Nesta etapa,
ele inicializa sem depender de PostgreSQL ou RabbitMQ. O encaminhamento para
os serviços será adicionado conforme eles forem implementados.

Na estrutura atual, as dependências e os scripts ficam no `package.json` raiz,
com lockfile npm. O pnpm Workspaces descrito no roadmap ainda está pendente.
Para executar o Gateway agora, a partir da raiz:

```bash
npm install
npm run start:gateway
```

Configure `GATEWAY_HTTP_PORT` no `.env` (padrão: `3000`). Valores fora de
`1–65535` ou que não sejam inteiros impedem a inicialização.

Rotas disponíveis:

| Rota | Finalidade |
|---|---|
| `GET /health` | Retorna `{"status":"ok","service":"api-gateway"}` |
| `GET /api/docs` | Interface Swagger |
| `GET /api/docs-json` | Documento OpenAPI |

O endpoint `/health` verifica apenas se o processo HTTP está respondendo;
não verifica a disponibilidade dos outros serviços.

Cada resposta recebe `x-correlation-id`. Um identificador enviado pelo cliente
é preservado quando contém de 1 a 128 caracteres alfanuméricos, `_` ou `-`;
caso contrário, um UUID é gerado. O identificador também fica disponível nos
headers da requisição para futuro encaminhamento aos serviços.

A validação global transforma os DTOs e rejeita campos não declarados. Os
endpoints de negócio, incluindo `/orders`, ainda não estão implementados.
O Gateway utiliza TypeScript strict e logs JSON do NestJS.

Verificações desta aplicação:

```bash
npm run typecheck:gateway
npm run build:gateway
npm run test:gateway
```

Os testes cobrem configuração de porta e requisições HTTP reais para saúde,
Swagger, correlação e validação de DTOs. O controller usado para testar
validação existe somente no módulo de testes.

A porta deverá ser configurada por variável de ambiente.

Exemplo de endereço:

```text
http://localhost:3000
```

A documentação Swagger deverá ficar disponível em uma rota como:

```text
http://localhost:3000/api/docs
```

---

## 10. API inicial

Endpoints previstos:

### Produtos

```http
POST /products
GET /products
GET /products/:id
PATCH /products/:id
```

### Pedidos

```http
POST /orders
GET /orders/:id
GET /orders
```

### Clientes

```http
POST /customers
GET /customers/:id
```

A propriedade de cada endpoint deverá respeitar o domínio de seu serviço.

O API Gateway deverá encaminhar as requisições sem duplicar regras de negócio.

---

## 11. Estratégia de testes

O projeto deverá possuir diferentes níveis de testes.

### Unitários

Validam regras de negócio isoladamente.

Exemplos:

- Cálculo do total de um pedido.
- Validação de quantidade de produtos.
- Regras de aprovação de pagamento.
- Validação de disponibilidade de estoque.

### Integração

Validam a integração entre módulos e infraestrutura.

Exemplos:

- Persistência no PostgreSQL.
- Publicação no RabbitMQ.
- Consumo de mensagens.
- ACK e NACK.
- Idempotência.
- Controle de transações.

### End-to-end

Validam fluxos completos através da API Gateway.

Exemplo:

```text
POST /orders
    |
    v
Order Service
    |
    v
RabbitMQ
    |
    +--> Payment
    |
    +--> Inventory
    |
    v
Order confirmado
```

Os testes devem verificar não somente a resposta HTTP inicial, mas também os efeitos assíncronos eventualmente produzidos.

---

## 12. Roadmap de desenvolvimento

O desenvolvimento será incremental.

### Fase 1 — Fundação

- Criar monorepo.
- Configurar pnpm workspaces.
- Configurar TypeScript.
- Criar aplicações NestJS.
- Configurar Docker Compose.
- Configurar PostgreSQL.
- Configurar RabbitMQ.
- Criar configurações de ambiente.

### Fase 2 — Microsserviços básicos

- Implementar API Gateway.
- Implementar Order Service.
- Implementar Payment Service.
- Implementar Inventory Service.
- Criar bancos independentes.
- Implementar endpoints REST iniciais.
- Validar comunicação síncrona de entrada pelo Gateway.

### Fase 3 — RabbitMQ e eventos

- Criar infraestrutura de mensageria.
- Implementar exchanges.
- Implementar filas.
- Configurar bindings.
- Criar contratos de eventos.
- Implementar produtores.
- Implementar consumidores.
- Implementar fluxo `order.created`.

### Fase 4 — Fluxo completo de pedidos

- Implementar processamento de pagamentos.
- Implementar reserva de estoque.
- Implementar eventos de aprovação e rejeição.
- Implementar atualização do pedido.
- Implementar Notification Service.
- Garantir consistência das transições de status.

### Fase 5 — Confiabilidade

- Implementar ACK/NACK.
- Implementar retry.
- Implementar Dead Letter Queue.
- Implementar idempotência.
- Implementar logs estruturados.
- Simular indisponibilidade de serviços.
- Testar mensagens duplicadas.

### Fase 6 — Consistência e transações

- Implementar Outbox Pattern.
- Implementar publisher de eventos pendentes.
- Implementar controle de concorrência.
- Implementar reservas seguras de estoque.
- Testar falhas entre persistência e publicação.

### Fase 7 — Escalabilidade

- Executar múltiplas instâncias de consumidores.
- Configurar prefetch.
- Testar concorrência.
- Medir throughput.
- Avaliar comportamento com filas acumuladas.
- Identificar gargalos.

### Fase 8 — Observabilidade

- Integrar OpenTelemetry.
- Implementar distributed tracing.
- Configurar Prometheus.
- Configurar Grafana.
- Criar dashboards.
- Monitorar latência, throughput e falhas.

---

## 13. Princípios arquiteturais

O desenvolvimento deverá respeitar os seguintes princípios:

1. Cada microsserviço possui responsabilidade de negócio bem definida.
2. Cada serviço é proprietário de seu banco de dados.
3. A comunicação assíncrona entre serviços ocorre por eventos.
4. Eventos representam fatos que já aconteceram.
5. Contratos de eventos devem ser explícitos e versionados.
6. Consumidores devem ser idempotentes.
7. Mensagens não devem ser confirmadas antes da persistência necessária.
8. Falhas temporárias devem possuir estratégia controlada de retry.
9. Falhas definitivas devem ser direcionadas à DLQ.
10. Não utilizar transações distribuídas como mecanismo padrão.
11. A consistência eventual deve ser considerada nas consultas e respostas.
12. O API Gateway não deve centralizar regras de negócio.
13. Não compartilhar entidades ou tabelas de domínio entre serviços.
14. A infraestrutura deve ser reproduzível por Docker Compose.

---

## 14. Escopo e evolução

Este projeto começa como uma aplicação educacional, mas deverá ser estruturado com padrões próximos aos utilizados em sistemas reais.

A prioridade inicial é construir uma arquitetura funcional, compreensível e testável.

Não será necessário implementar Kubernetes, cloud, gateways de pagamento reais ou infraestrutura de produção no primeiro momento.

Essas tecnologias poderão ser adicionadas depois que os fundamentos estiverem funcionando.

O sucesso do projeto não será medido pela quantidade de ferramentas utilizadas, mas pela qualidade da implementação dos conceitos de sistemas distribuídos.

---

## 15. Objetivo final

Ao final do desenvolvimento, o sistema deverá permitir:

- Criar pedidos através de uma API.
- Processar pagamentos de forma assíncrona.
- Reservar estoque de forma concorrente e segura.
- Publicar e consumir eventos com RabbitMQ.
- Tratar mensagens duplicadas.
- Recuperar falhas através de retries.
- Encaminhar mensagens não processáveis para DLQ.
- Garantir publicação confiável utilizando Outbox Pattern.
- Acompanhar o fluxo de uma operação entre diferentes serviços.
- Executar testes de carga e analisar o comportamento dos consumidores.

O projeto servirá como laboratório prático para aprofundar conhecimentos em Node.js, NestJS, mensageria, arquitetura distribuída e engenharia backend.