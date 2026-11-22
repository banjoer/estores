# UX brief — Estores

## Contexto

Casa com **9 estores Shelly** em **5 divisões**. O utilizador controla-os pelo
telemóvel, em casa, em português. Existe um protótipo Android anterior cuja
interface é uma lista vertical de cartões com `SUBIR / PARAR / DESCER`,
percentagem e `DEFINIR` por estore.

## Utilizador

- **Primário:** Pedro, dono da casa, telemóvel na mão.
- **Secundário:** quem estiver em casa (sem contas nem permissões nesta fase).
- Contexto de uso: pé, à porta, no sofá, antes de dormir — sessões curtas.

## Tarefas, por prioridade

1. **Controlar um estore** (subir, parar, descer).
2. **Controlar todos ao mesmo tempo** (abrir/fechar a casa).
3. **Definir uma posição exata** (ex.: 30%).
4. **Confiar em horários** (nascer/pôr do sol).
5. **Aplicar cenários** (Manhã, Cinema, Noite).

## Restrições

- Telemóvel, dark mode, uma mão.
- Frontend atual: HTML puro para revisão visual.
- Backend: Shelly JSON-RPC (`Shelly.Cover.Open/Close/Stop/GoToPosition`).
- Sem autenticação, sem multi-utilizador, sem cloud nesta fase.
- Português de Portugal.

## Não-objetivos (agora)

- Contas, permissões, partilha com convidados.
- App nativa ou loja de aplicações.
- Gestão de energia, consumos ou sensores.
- Edição avançada de automações dentro da app.

## Assunções a validar

- `0% = fechado`, `100% = aberto` corresponde à expectativa do utilizador.
- O utilizador quer ver o estado de todos os estores sem scroll infinito.
- “Abrir tudo” e “Fechar tudo” são usados mais do que cenas nomeadas.
- Horários podem ser só dois (nascer e pôr do sol) na primeira versão.
- Offline/local é aceitável; controlo remoto fica para depois.

## Sinais de sucesso

- Ajustar um estore: **≤ 2 interações** a partir do ecrã inicial.
- Fechar a casa: **1 toque**.
- Estado atual legível sem tocar em nada.
- Nenhum toque ambíguo entre “abrir” e “fechar”.
- Tarefas concluídas sem instruções em teste com 5 users.

## Teste com 5 utilizadores

Script de 3 tarefas, think-aloud, sem perguntas indutoras:

1. “Abre a sacada pequena da sala até meio.”
2. “Fecha todos os estores da casa.”
3. “Deixa a sala a 15% para ver um filme.”

Medir: sucesso por tarefa, tempo, erros, toques, compreensão do estado,
preferência A vs B. Severidade 0–4 por achado.

## Perguntas abertas

- 0% deve significar fechado em toda a UI, incluindo o Shelly?
- Agrupar por divisão chega, ou há necessidade de grupos por orientação solar?
- Quantas cenas nomeadas são realmente usadas?
- O ecrã inicial deve assumir “tudo fechado à noite” ou mostrar sempre o estado?
