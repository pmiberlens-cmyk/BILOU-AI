
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } =
  await import("@whiskeysockets/baileys");

const pino = require("pino");

async function startBilouAI() {
  const { state, saveCreds } =
    await useMultiFileAuthState("./session");

  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: "silent" }),
    markOnlineOnConnect: false
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", ({ connection, lastDisconnect }) => {
    if (connection === "open") {
      console.log("BILOU AI CONNECTED!");
    }

    if (connection === "close") {
      const reconnect =
        lastDisconnect?.error?.output?.statusCode !==
        DisconnectReason.loggedOut;

      if (reconnect) startBilouAI();
    }
  });

  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    if (type !== "notify") return;

    for (const msg of messages) {
      if (!msg.message || msg.key.fromMe) continue;

      const text =
        msg.message.conversation ||
        msg.message.extendedTextMessage?.text ||
        msg.message.imageMessage?.caption ||
        msg.message.videoMessage?.caption ||
        "";

      const command = text.trim().toLowerCase();
      const jid = msg.key.remoteJid;

      let reply = "";

      if (command === "!menu") {
        reply = `🤖 BILOU AI

Bienvenue chez BILOU DIGITAL !

Voici mes commandes :

!menu - Afficher le menu
!info - Informations sur le bot
!owner - Contacter le propriétaire
!ping - Vérifier si le bot fonctionne

Merci d'utiliser BILOU AI ❤️`;
      }

      else if (command === "!info") {
        reply = `🤖 BILOU AI
Version : 1.0.0
Créateur : Bilou Digital
Statut : Actif
Type : Bot WhatsApp à commandes`;
      }

      else if (command === "!owner") {
        reply = "👑 Créateur : Bilou Digital\nContactez directement l'administrateur.";
      }

      else if (command === "!ping") {
        reply = "🏓 PONG!\nBILOU AI fonctionne correctement. ✅";
      }

      else {
        continue;
      }

      await sock.sendMessage(jid, { text: reply });
    }
  });
}

startBilouAI().catch(console.error);
