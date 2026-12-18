import crypto from 'crypto';
import tls from 'tls';

function safeEmail(value) {
  const email = String(value || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('That recipient address is not valid.');
  }
  return email;
}

function dotStuff(value) {
  return String(value || '').replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..');
}

function sessionReader(socket) {
  let buf = '';
  let failed = null;
  socket.on('data', (chunk) => {
    buf += chunk.toString('utf8');
  });
  socket.on('error', (error) => {
    failed = error;
  });
  return async function readReply() {
    const started = Date.now();
    while (Date.now() - started < 12000) {
      if (failed) throw failed;
      const parts = buf.split(/\r?\n/);
      let end = -1;
      for (let i = 0; i < parts.length; i += 1) {
        if (/^\d{3} /.test(parts[i])) {
          end = i;
          break;
        }
      }
      if (end >= 0 && parts.length > end + 1) {
        const last = parts[end];
        buf = parts.slice(end + 1).join('\n');
        const code = Number(last.slice(0, 3));
        if (code >= 400) throw new Error(last);
        return last;
      }
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    throw new Error('Gmail took too long to answer.');
  };
}

async function sendThroughGmail({ user, pass, to, subject, text, html }) {
  const socket = tls.connect({ host: 'smtp.gmail.com', port: 465, servername: 'smtp.gmail.com' });
  const readReply = sessionReader(socket);
  await new Promise((resolve, reject) => {
    socket.once('secureConnect', resolve);
    socket.once('error', reject);
  });
  const write = (line) => socket.write(`${line}\r\n`);
  try {
    await readReply();
    write('EHLO orzox.vercel.app');
    await readReply();
    write('AUTH LOGIN');
    await readReply();
    write(Buffer.from(user).toString('base64'));
    await readReply();
    write(Buffer.from(pass).toString('base64'));
    await readReply();
    write(`MAIL FROM:<${user}>`);
    await readReply();
    write(`RCPT TO:<${to}>`);
    const accepted = await readReply();
    if (!accepted.includes(to) && !/^250 /.test(accepted)) {
      throw new Error(`Gmail did not accept ${to} as the recipient.`);
    }
    write('DATA');
    await readReply();
    const boundary = `orzo_${Date.now()}`;
    const safeSubject = String(subject || 'Your ORZO account is ready').replace(/[\r\n]+/g, ' ');
    const message = [
      `From: ORZO <${user}>`,
      `To: ${to}`,
      `Date: ${new Date().toUTCString()}`,
      `Message-ID: <${Date.now()}.${boundary}@orzox.vercel.app>`,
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
    await readReply();
    write('QUIT');
  } finally {
    socket.end();
  }
}

function welcomeMail(body) {
  const subject = String(body.subject || '');
  const text = String(body.text || '');
  const allowedSubject = subject.startsWith('Your ORZO ') || subject.startsWith('Welcome to ORZO,');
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
