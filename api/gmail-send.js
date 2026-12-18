const crypto = require('crypto');
const tls = require('tls');

function safeEmail(value) {
  const email = String(value || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('That recipient address is not valid.');
  }
  return email;
}

function readReply(socket) {
  return new Promise((resolve, reject) => {
    let buf = '';
    const timer = setTimeout(() => {
      cleanup();
      reject(new Error('Gmail took too long to answer.'));
    }, 10000);
    function onData(chunk) {
      buf += chunk.toString('utf8');
      const lines = buf.split(/\r?\n/).filter((line) => line.length > 0);
      const last = lines[lines.length - 1] || '';
      if (!/^\d{3} /.test(last)) return;
      cleanup();
      const code = Number(last.slice(0, 3));
      if (code >= 400) reject(new Error(last));
      else resolve(buf);
    }
    function onError(error) {
      cleanup();
      reject(error);
    }
    function cleanup() {
      clearTimeout(timer);
      socket.off('data', onData);
      socket.off('error', onError);
    }
    socket.on('data', onData);
    socket.on('error', onError);
  });
}

function command(socket, line) {
  socket.write(`${line}\r\n`);
  return readReply(socket);
}

function dotStuff(value) {
  return String(value || '').replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..');
}

async function sendThroughGmail({ user, pass, to, subject, text, html }) {
  const socket = tls.connect({ host: 'smtp.gmail.com', port: 465, servername: 'smtp.gmail.com' });
  await new Promise((resolve, reject) => {
    socket.once('secureConnect', resolve);
    socket.once('error', reject);
  });
  try {
    await readReply(socket);
    await command(socket, 'EHLO orzox.vercel.app');
    await command(socket, 'AUTH LOGIN');
    await command(socket, Buffer.from(user).toString('base64'));
    await command(socket, Buffer.from(pass).toString('base64'));
    await command(socket, `MAIL FROM:<${user}>`);
    await command(socket, `RCPT TO:<${to}>`);
    await command(socket, 'DATA');
    const boundary = `orzo_${Date.now()}`;
    const safeSubject = String(subject || 'Your ORZO account is ready').replace(/[\r\n]+/g, ' ');
    const message = [
      `From: ORZO <${user}>`,
      `To: ${to}`,
      `Subject: ${safeSubject}`,
      'MIME-Version: 1.0',
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset=utf-8',
      '',
      dotStuff(text),
      `--${boundary}`,
      'Content-Type: text/html; charset=utf-8',
      '',
      dotStuff(html),
      `--${boundary}--`,
      '',
    ].join('\r\n');
    socket.write(`${message}\r\n.\r\n`);
    await readReply(socket);
    socket.write('QUIT\r\n');
  } finally {
    socket.end();
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'POST only' });
    return;
  }
  const user = String(process.env.SMTP_USER || '').trim();
  const pass = String(process.env.SMTP_PASS || '');
  if (!user || !pass) {
    res.status(503).json({ error: 'Add SMTP_USER and SMTP_PASS for the Gmail account on the Vercel project, then redeploy.' });
    return;
  }
  const body = req.body || {};
  const to = safeEmail(body.to);
  const subject = String(body.subject || '');
  const text = String(body.text || '');
  const canonical = `${to}\n${subject}\n${text}`;
  const expected = crypto.createHmac('sha256', pass).update(canonical).digest('hex');
  const provided = String(req.headers['x-orzo-mail-secret'] || '');
  const expectedBuf = Buffer.from(expected);
  const providedBuf = Buffer.from(provided);
  if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
    res.status(401).json({ error: 'Gmail sign-in on Vercel does not match the application server.' });
    return;
  }
  try {
    await sendThroughGmail({ user, pass, to, subject, text, html: String(body.html || '') });
    res.status(200).json({ sent: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gmail did not accept the welcome email.';
    res.status(502).json({ error: message });
  }
};
