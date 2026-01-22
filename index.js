const express = require('express');
const { resolve } = require('path');

const app = express();
const port = 3010;

app.use(express.static('static'));

app.get('/', (req, res) => {
  res.sendFile(resolve(__dirname, 'pages/index.html'));
});

app.listen(port, () => {
  console.log(`Example app listening at http://localhost:${port}`);
});
import express from 'express';
import makeWASocket, { useMultiFileAuthState } from '@whiskeysockets/baileys';

const app = express();
app.use(express.json());

let GRUPO_PERMITIDO = ''; // vazio lista IDs, preenchido restringe

app.get('/', (req, res) => {
  res.json({
    status: 'online',
    grupoPermitido: GRUPO_PERMITIDO || 'modo descoberta',
  });
});

app.post('/grupo', (req, res) => {
  const { id } = req.body;
  GRUPO_PERMITIDO = id || '';
  res.json({
    ok: true,
    grupoPermitido: GRUPO_PERMITIDO || 'modo descoberta',
  });
});

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: true,
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0];
    if (!msg.message) return;

    const from = msg.key.remoteJid;
    if (!from.endsWith('@g.us')) return;

    const text =
      msg.message.conversation || msg.message.extendedTextMessage?.text;

    if (!text) return;

    // modo descoberta
    if (GRUPO_PERMITIDO === '') {
      if (text === '!id') {
        await sock.sendMessage(from, { text: `ID deste grupo: ${from}` });
      }
      return;
    }

    // modo restrito
    if (from !== GRUPO_PERMITIDO) return;

    if (text === '!id') {
      await sock.sendMessage(from, { text: `ID deste grupo: ${from}` });
      return;
    }

    if (text.toLowerCase() === '!oi') {
      await sock.sendMessage(from, { text: 'Estou online e atento.' });
    }
  });
}

startBot();

app.listen(3010, () => {
  console.log('Express rodando na porta 3000');
});
