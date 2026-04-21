import {
  makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  type WASocket,
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import qrcode from 'qrcode-terminal';
import { config } from './config.js';
import { logger } from './logger.js';
import { commands, parseCommand } from './commands.js';

/**
 * Extrae el texto plano de un mensaje de Baileys, sin importar si viene
 * como conversation, extendedTextMessage, imagen con caption, etc.
 */
function extractText(msg: any): string {
  return (
    msg?.message?.conversation ||
    msg?.message?.extendedTextMessage?.text ||
    msg?.message?.imageMessage?.caption ||
    msg?.message?.videoMessage?.caption ||
    ''
  );
}

function isAllowed(jid: string): boolean {
  if (config.allowedNumbers.length === 0) return true;
  const digits = jid.split('@')[0];
  return config.allowedNumbers.includes(digits);
}

async function connect(): Promise<WASocket> {
  const { state, saveCreds } = await useMultiFileAuthState(config.authDir);
  const { version, isLatest } = await fetchLatestBaileysVersion();
  logger.info({ version, isLatest }, 'Baileys version');

  const sock = makeWASocket({
    version,
    auth: state,
    printQRInTerminal: false,
    logger: logger.child({ mod: 'baileys' }) as any,
    syncFullHistory: false,
    markOnlineOnConnect: true,
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('\n📱 Escanea este QR con WhatsApp (Ajustes → Dispositivos vinculados):\n');
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'close') {
      const statusCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
      logger.warn({ statusCode, shouldReconnect }, 'Conexión cerrada');
      if (shouldReconnect) {
        connect().catch((err) => logger.error(err, 'Fallo al reconectar'));
      } else {
        logger.error('Sesión cerrada definitivamente. Borra el directorio ' + config.authDir + ' y vuelve a emparejar.');
        process.exit(1);
      }
    } else if (connection === 'open') {
      logger.info('✅ Conectado a WhatsApp');
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const msg of messages) {
      if (!msg.message || msg.key.fromMe) continue;
      const from = msg.key.remoteJid;
      if (!from) continue;
      if (!isAllowed(from)) {
        logger.debug({ from }, 'Número no autorizado, ignorando');
        continue;
      }

      const text = extractText(msg);
      if (!text) continue;

      logger.info({ from, text: text.slice(0, 80) }, 'Mensaje entrante');

      const parsed = parseCommand(text);
      if (!parsed) continue;

      const handler = commands.get(parsed.name);
      if (!handler) {
        await sock.sendMessage(from, {
          text: `Comando desconocido: ${parsed.name}. Usa ${config.commandPrefix}help`,
        });
        continue;
      }

      try {
        const reply = await handler({ from, body: text, args: parsed.args });
        await sock.sendMessage(from, { text: reply });
      } catch (err) {
        logger.error({ err, cmd: parsed.name }, 'Error ejecutando comando');
        await sock.sendMessage(from, {
          text: 'Ocurrió un error procesando tu comando.',
        });
      }
    }
  });

  return sock;
}

connect().catch((err) => {
  logger.error(err, 'Fallo al arrancar el bot');
  process.exit(1);
});
