# baileys-free-bot

Bot de WhatsApp **auto-hospedado y gratuito** usando [Baileys](https://github.com/WhiskeySockets/Baileys). Alternativa open-source a servicios de pago tipo **Green API**, **Twilio WhatsApp** o **360dialog**.

No paga mensajes, no paga cuotas mensuales, no depende de un tercero. Solo tu número, tu servidor y un `docker compose up`.

## ¿Qué trae dentro?

- ✅ Login por QR (emparejamiento multi-dispositivo)
- ✅ Persistencia de sesión (no re-escaneo al reiniciar)
- ✅ Reconexión automática ante caídas
- ✅ Router de comandos extensible (`!ping`, `!help`, `!echo`, `!ai`)
- ✅ Integración opcional con **OpenAI / Anthropic / Gemini**
- ✅ Lista blanca de números autorizados
- ✅ Dockerfile + docker-compose listos para servidor
- ✅ Logging estructurado con `pino`

## Arranque rápido (5 minutos)

### Opción A — Node directo

```bash
git clone https://github.com/Diegojh1/baileys-free-bot.git
cd baileys-free-bot

npm install
cp .env.example .env
# (opcional) edita .env si quieres activar IA o restringir números

npm run dev
```

Escanea el QR que aparece en la terminal desde **WhatsApp → Ajustes → Dispositivos vinculados → Vincular un dispositivo**.

### Opción B — Docker

```bash
git clone https://github.com/Diegojh1/baileys-free-bot.git
cd baileys-free-bot

cp .env.example .env
docker compose up -d
docker compose logs -f bot   # para ver el QR la primera vez
```

La sesión se guarda en `./auth/` — mientras exista esa carpeta no vuelves a escanear QR.

## Uso

Desde cualquier chat, envía:

```
!ping        →  pong
!help        →  lista de comandos
!echo hola   →  hola
!ai ¿qué es baileys?   →  respuesta de IA (si está configurada)
```

## Configurar IA (opcional)

Edita `.env`:

```bash
AI_PROVIDER=openai                # o anthropic, o gemini
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
```

Proveedores soportados:

| Proveedor   | Variable key             | Modelo por defecto              |
|-------------|--------------------------|---------------------------------|
| OpenAI      | `OPENAI_API_KEY`         | `gpt-4o-mini`                   |
| Anthropic   | `ANTHROPIC_API_KEY`      | `claude-haiku-4-5-20251001`     |
| Google      | `GEMINI_API_KEY`         | `gemini-2.0-flash`              |

Cada uno se invoca con `fetch` directo, sin SDKs — el repo queda liviano.

## Restringir quién puede usar el bot

Por defecto cualquier número que te escriba puede ejecutar comandos. Para limitarlo, pon una lista coma-separada en `.env`:

```bash
ALLOWED_NUMBERS=573001234567,573009876543
```

Los números deben ir en formato internacional **sin `+` ni espacios**.

## Agregar tus propios comandos

Abre `src/commands.ts` y añade:

```ts
commands.set('clima', async ({ args }) => {
  const ciudad = args.join(' ') || 'Medellín';
  // ... tu lógica
  return `El clima en ${ciudad} es soleado ☀️`;
});
```

El comando queda disponible automáticamente como `!clima <ciudad>`.

Cada handler recibe:

```ts
interface CommandContext {
  from: string;   // JID del remitente (ej: "573001234567@s.whatsapp.net")
  body: string;   // texto completo del mensaje
  args: string[]; // palabras tras el comando
}
```

## Arquitectura

```
src/
├── index.ts       # arranque, conexión, loop de mensajes
├── config.ts      # parseo de env
├── logger.ts      # pino
├── commands.ts    # router + comandos built-in
└── ai.ts          # capa única para OpenAI / Anthropic / Gemini
```

El flujo:

```
WhatsApp ──► Baileys ──► messages.upsert event
                              │
                              ▼
                       extractText()
                              │
                              ▼
                       parseCommand()  ──► null → ignorar
                              │
                              ▼
                    commands.get(name) ──► ejecutar handler
                              │
                              ▼
                      sock.sendMessage(reply)
```

## Deploy en un VPS

Funciona en cualquier VPS con Docker (DigitalOcean, Hetzner, Oracle Free Tier, EC2 t4g.nano…):

```bash
# En tu VPS
git clone https://github.com/Diegojh1/baileys-free-bot.git
cd baileys-free-bot
cp .env.example .env
nano .env                  # configura tus claves
docker compose up -d
docker compose logs -f     # escanea QR la primera vez
```

La carpeta `auth/` persiste la sesión. Puedes hacer backup de ella para restaurar en otro servidor sin reemparejar.

## Notas legales y de uso

- WhatsApp no ofrece una API oficial para cuentas personales. Baileys reimplementa el protocolo multi-dispositivo haciendo ingeniería inversa del cliente web.
- Usar este bot para **spam masivo** o para fines que violen los [Términos de servicio de WhatsApp](https://www.whatsapp.com/legal/terms-of-service) puede resultar en que **bloqueen tu número**. Úsalo para automatizar tus propios flujos, atención al cliente consentida, bots informativos, etc.
- No hay garantía de estabilidad: si WhatsApp cambia el protocolo, Baileys puede romperse hasta que la comunidad publique un parche. Mantén `@whiskeysockets/baileys` al día.

## Contribuir

Pull requests bienvenidas. Formato y estilo: `prettier` + `eslint` por defecto (no configurados en este starter para no imponer decisiones).

## Licencia

MIT — ver [LICENSE](./LICENSE). Úsalo, modifícalo, rebautízalo, cóbralo. Lo único que no puedes es quitarme la atribución.
