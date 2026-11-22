# Estores

Duas direções de UX para controlar **9 estores Shelly** em **5 divisões** a
partir do telemóvel. Protótipos em HTML puro, dark mode, mobile-first.

## Protótipos

| | Direção | Ficheiro | Foco |
|---|---|---|---|
| **A** | Painel direto | [`a-painel.html`](a-painel.html) | Um estore de cada vez, posições exatas, tudo à vista |
| **B** | Casa por intenções | [`b-rotinas.html`](b-rotinas.html) | Cenas, todos ao mesmo tempo, automações e estado agregado |

| Painel (A) | Casa (B) |
|---|---|
| ![Painel](screens/a.png) | ![Casa](screens/b.png) |

Abre [`index.html`](index.html) para a comparação lado a lado com previews.

## Como ver

Local:

```bash
cd estores
python3 -m http.server 8080
# http://localhost:8080
```

Ou abre os ficheiros diretamente no browser. Não há build, dependências, nem
rede: tudo é HTML/CSS/JS inline.

## O que está simulado

- Movimento dos estores (timers locais de 80 ms).
- Comandos Shelly mostrados no rodapé de cada protótipo:
  `Shelly.Cover.Open`, `.Close`, `.Stop`, `.GoToPosition`.
- Convenção usada: **0% = fechado**, **100% = aberto**.
- Sem contas, sem autenticação, sem dados reais.

## Inventário usado

- **Sala** — Sacada pequena, Sacada grande, Estore pequeno
- **Quarto** — Janela, Varanda
- **Cozinha** — Janela, Porta
- **Escritório** — Janela
- **Corredor** — Topo

## Estrutura

```
.
├── index.html          # comparação + previews
├── a-painel.html       # opção A
├── b-rotinas.html      # opção B
└── docs/
    ├── ux-brief.md     # brief, tarefas priorizadas, teste com 5 users
    └── ux-flows.md     # fluxos e modelo de estados
```

## Próximos passos

1. Escolher a direção (ou híbrido) depois de testar as duas.
2. Ligar os controlos ao JSON-RPC real dos Shelly.
3. Testar com 5 utilizadores as 3 tarefas do brief.
4. Iterar a opção escolhida para o protótipo Android.

## Contexto

Pedido: “9 estores agrupados por divisão; tarefas por esta ordem — um estore,
todos, posições exatas, horários, cenários; telemóvel; Shelly JSON-RPC; dark
mode; frontend em HTML puro para ver.”

Este repositório é uma exploração de UX, não a app final.
