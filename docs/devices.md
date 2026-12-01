# Dispositivos — estores

Estores são dispositivos Shelly Gen2+ (JSON-RPC). Adicionar, editar e remover
dentro da app. Tudo persiste em `localStorage`; não há backend nem base de dados.

## Modelo

```json
{
  "version": 1,
  "devices": [
    {
      "id": "dabc123",
      "name": "Sacada pequena",
      "room": "Sala",
      "ip": "192.168.1.100",
      "channel": 0,
      "pos": 60
    }
  ]
}
```

- **Nome** — etiqueta na UI. Obrigatório.
- **Divisão** — agrupa o estore na app. Texto livre com sugestões das divisões
  existentes.
- **IP** — IPv4 do Shelly. O formulário sugere o próximo livre a partir de
  `192.168.1.100`.
- **Canal** — `0` por omissão. Só se um Shelly controlar mais do que um estore.
- **pos** — última posição conhecida (`0` fechado, `100` aberto). Persistida
  localmente; não é lida do dispositivo.

## Comandos

| Ação | Pedido |
|---|---|
| Abrir | `GET http://<ip>/rpc/Cover.Open?id=<canal>` |
| Fechar | `GET http://<ip>/rpc/Cover.Close?id=<canal>` |
| Parar | `GET http://<ip>/rpc/Cover.Stop?id=<canal>` |
| Posição | `GET http://<ip>/rpc/Cover.GoToPosition?id=<canal>&pos=<0-100>` |

`fetch(..., { mode: "no-cors" })` — pedido simples, sem preflight. A resposta é
opaca, por isso a app mostra “enviado”, não “confirmado”. O estado é otimista e
guardado localmente.

## Presets de reposição

- **Repor demo** — substitui tudo pelos 9 estores de demonstração (IPs
  `192.168.1.100`–`.108`).
- **Repor casa** — limpa tudo e cria 4 estores: Sala, Quarto Júlia, Quarto Pais
  e Cozinha. Todos usam o mesmo IP `192.168.1.100`; os canais são 0, 1, 2 e 3,
  porque cada estore é um canal distinto do mesmo Shelly.

## Limitações do browser

- **HTTPS → HTTP local é bloqueado** (mixed content). A app deteta e entra em
  modo demo. Para comandos reais, serve a app por HTTP na rede local:
  `python3 -m http.server 8080`.
- **CORS** — os Shelly não enviam sempre cabeçalhos CORS. Por isso os comandos
  usam `no-cors`; o “Testar” tenta ler `Shelly.GetDeviceInfo` e, se não
  conseguir, confirma apenas que o IP respondeu.
- O telemóvel tem de estar na mesma rede dos Shelly.

## Teste

`node tests/core.test.js` valida IPs, sugestão de IP, agrupamento e URLs.
