# UX flows — Estores

Convenção: **0% = fechado**, **100% = aberto**. Todos os comandos mapeiam para
`Shelly.Cover.*` via JSON-RPC.

## Fluxo principal — controlar um estore

```mermaid
flowchart TD
  A[Abrir app] --> B[Ver estado da casa]
  B --> C{Qual tarefa?}
  C -->|Um estore| D[Escolher divisão]
  D --> E[Escolher estore]
  E --> F{Como?}
  F -->|Abrir / Fechar| G[Shelly.Cover.Open / Close]
  F -->|Parar| H[Shelly.Cover.Stop]
  F -->|Posição| I[Shelly.Cover.GoToPosition]
  G --> J[Posição anima até ao alvo]
  H --> K[Posição congela]
  I --> L[Posição anima até ao valor]
  J --> M[Estado e agregados atualizam]
  K --> M
  L --> M
```

## Fluxo — casa inteira ou cena

```mermaid
flowchart TD
  A[Ecrã inicial] --> B{Intenção}
  B -->|Todos| C[Abrir tudo / Fechar tudo]
  B -->|Cena| D[Manhã / Cinema / Noite]
  C --> E[Comando em grupo 9 estores]
  D --> F[Alvos por divisão]
  E --> G[Estores animam em paralelo]
  F --> G
  G --> H[Anel e resumo atualizam]
  H --> I[Toast confirma a ação]
```

## Fluxo — automação

```mermaid
flowchart TD
  A[Ver automações] --> B[Nascer do sol 07:29]
  A --> C[Pôr do sol 17:42]
  B --> D{Switch}
  C --> D
  D -->|On| E[Agenda ativa]
  D -->|Off| F[Agenda suspensa]
  E --> G[Executa e mostra última execução]
  F --> H[Badge muda para suspensa]
```

## Modelo de estados de um estore

```mermaid
stateDiagram-v2
  [*] --> Fechado
  Fechado --> ASubir: Abrir
  ASubir --> Aberto: chega a 100
  ASubir --> Parado: Parar
  Parado --> ASubir: Abrir
  Parado --> ADescer: Fechar
  Aberto --> ADescer: Fechar
  ADescer --> Fechado: chega a 0
  ADescer --> Parado: Parar
  Fechado --> Posicao: GoToPosition n
  Aberto --> Posicao: GoToPosition n
  Posicao --> Aberto: Abrir
  Posicao --> Fechado: Fechar
```

## Regras de interface

- O estado visível vem da posição, não do último botão.
- “Parar” nunca altera a posição; só cancela o movimento.
- Ações em grupo são idempotentes: aplicar “Fechar tudo” duas vezes não faz
  nada de diferente.
- Um estore em movimento mostra direção (`a subir` / `a descer`) até chegar.
- O anel da casa usa a média das posições; o texto usa a contagem de abertos.
