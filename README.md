# Estores

App para controlar **9 estores Shelly** em **5 divisões** a partir do telemóvel.
Dois protótipos de UX em HTML puro, dark mode, agora funcionais: gerem
dispositivos em `localStorage` e enviam comandos reais por Shelly JSON-RPC.

## Protótipos

| | Direção | Ficheiro | Foco |
|---|---|---|---|
| **A** | Painel direto | [`a-painel.html`](a-painel.html) | Um estore de cada vez, posições exatas, tudo à vista |
| **B** | Casa por intenções | [`b-rotinas.html`](b-rotinas.html) | Cenas, todos ao mesmo tempo, automações e estado agregado |

| Painel (A) | Casa (B) |
|---|---|
| ![Painel](screens/a.png) | ![Casa](screens/b.png) |

Abre [`index.html`](index.html) para a comparação lado a lado.

## O que já faz

- **Enviar comandos** — `Cover.Open`, `Cover.Close`, `Cover.Stop`,
  `Cover.GoToPosition` por HTTP para cada Shelly.
- **Gerir dispositivos** — botão de engrenagem: adicionar, editar e remover.
  Cada estore tem nome, divisão, IP e canal. Tudo persiste em `localStorage`.
- **Sugestão de IP** — o formulário propõe o próximo livre a partir de
  `192.168.1.100`.
- **Mudar IP** — edita o estore na lista e guarda; os comandos seguem o novo IP.
- **Dois presets de reposição** — **Repor demo** (9 estores) e **Repor casa**
  (4 estores: Sala, Quarto Júlia, Quarto Pais, Cozinha; todos em
  `192.168.1.100`, canais 0–3).
- **Modo demo** — quando a página não está em HTTP, os botões animam e mostram o
  comando sem enviar nada. Podes forçar demo/real no painel de dispositivos.
- **Estado local** — a posição de cada estore é guardada localmente e restaurada
  ao abrir.

## Como ver

Local, em HTTP (necessário para comandos reais):

```bash
cd estores
python3 -m http.server 8080
# no PC:    http://localhost:8080
# no phone: http://<ip-do-pc>:8080  (mesma rede Wi-Fi)
```

Abrir os ficheiros diretamente (`file://`) funciona para ver a UI, mas entra em
modo demo: o browser não deixa uma página local falar com IPs da LAN de forma
fiável.

## Adicionar um estore

1. Engrenagem no canto superior direito.
2. **Adicionar estore**.
3. Nome, divisão, IP (sugerido `192.168.1.100`+) e canal (`0` por omissão).
4. **Testar** para confirmar que o IP responde; **Guardar**.

Para mudar o IP mais tarde: engrenagem → tocar no estore → alterar IP → Guardar.

![Adicionar estore](screens/settings.png)

## Comandos enviados

| Ação | Pedido |
|---|---|
| Abrir | `GET http://<ip>/rpc/Cover.Open?id=<canal>` |
| Fechar | `GET http://<ip>/rpc/Cover.Close?id=<canal>` |
| Parar | `GET http://<ip>/rpc/Cover.Stop?id=<canal>` |
| Posição | `GET http://<ip>/rpc/Cover.GoToPosition?id=<canal>&pos=<0-100>` |

Pedidos `no-cors` (simples, sem preflight). A resposta é opaca, por isso a app
mostra “enviado”, não “confirmado”. Convenção: **0% = fechado**, **100% =
aberto**.

## Limitações

- **HTTPS → HTTP local é bloqueado** pelo browser (mixed content). O GitHub Pages
  é HTTPS, por isso a demo live corre em modo demo. Para comandos reais serve a
  app por HTTP na LAN.
- **CORS** — os Shelly não enviam sempre cabeçalhos CORS. “Testar” tenta ler
  `Shelly.GetDeviceInfo`; se não conseguir, confirma apenas que o IP respondeu.
- O telemóvel tem de estar na mesma rede dos Shelly.

Detalhe do modelo e dos comandos: [`docs/devices.md`](docs/devices.md).

## Estrutura

```
.
├── index.html          # comparação + previews
├── a-painel.html       # opção A
├── b-rotinas.html      # opção B
├── css/settings.css    # painel de dispositivos e ações de topo
├── js/
│   ├── estores-core.js # storage, validação, URLs, fetch
│   ├── settings.js     # adicionar/editar/remover
│   ├── page-a.js
│   └── page-b.js
├── tests/core.test.js
└── docs/
    ├── ux-brief.md
    ├── ux-flows.md
    └── devices.md
```

## Testes

```bash
node tests/core.test.js
```

Valida IPs, sugestão de IP, agrupamento por divisão, normalização e URLs de
comando.

## Próximos passos

1. Escolher a direção (ou híbrido) depois de testar as duas.
2. Confirmar no Shelly real: método GET, canal e resposta.
3. Testar com 5 utilizadores as 3 tarefas do brief.
4. Levar a direção escolhida para o protótipo Android.
