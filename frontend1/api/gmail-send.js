import crypto from 'crypto';
import tls from 'tls';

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

function welcomeMail(body) {
  const subject = String(body.subject || '');
  const text = String(body.text || '');
  const allowedSubject = subject === 'Your ORZO account is ready' || subject.startsWith('Welcome to ORZO,');
  if (!allowedSubject || !text.includes('Temporary password:') || !text.includes('An ORZO administrator created')) {
    throw new Error('This relay only sends ORZO welcome email.');
  }
  const user = String(process.env.SMTP_USER || body.user || '').trim();
  const pass = String(process.env.SMTP_PASS || body.pass || '');
  if (!user || !pass) throw new Error('Gmail sign-in is missing on the application server.');
  if (!/@gmail\.com$/i.test(user) && !/@googlemail\.com$/i.test(user)) {
    throw new Error('The welcome email sender must be a Gmail address.');
  }
  const to = safeEmail(body.to);
  const canonical = `${to}\n${subject}\n${text}`;
  const expected = crypto.createHmac('sha256', pass).update(canonical).digest('hex');
  const provided = String(body._secretHeader || '');
  const expectedBuf = Buffer.from(expected);
  const providedBuf = Buffer.from(provided);
  if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
    throw new Error('Gmail sign-in was rejected.');
  }
  return { user, pass, to, subject, text, html: String(body.html || '') };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'POST only' });
    return;
  }
  try {
    const body = req.body || {};
    body._secretHeader = req.headers['x-orzo-mail-secret'] || '';
    const mail = welcomeMail(body);
    await sendThroughGmail(mail);
    res.status(200).json({ sent: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gmail did not accept the welcome email.';
    const status = /only sends|rejected|missing|must be a Gmail|not valid/i.test(message) ? 401 : 502;
    res.status(status).json({ error: message });
  }
}
