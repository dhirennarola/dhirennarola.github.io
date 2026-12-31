// The few mail server commands needed to send one mail over a secure socket.
const enc = new TextEncoder();
const b64 = (s) => btoa(String.fromCharCode(...enc.encode(s)));

export async function smtpSend(socket, { user, pass }, from, to, raw) {
  const reader = socket.readable.getReader();
  const writer = socket.writable.getWriter();
  const decoder = new TextDecoder();
  let buffer = '';

  const reply = async () => {
    for (;;) {
      const done = buffer.match(/^(?:\d{3}-.*\r\n)*(\d{3}) .*\r\n/);
      if (done) {
        buffer = buffer.slice(done[0].length);
        return { code: Number(done[1]), text: done[0].trim() };
      }
      const chunk = await reader.read();
      if (chunk.done) throw new Error('The mail server closed the connection');
      buffer += decoder.decode(chunk.value, { stream: true });
    }
  };
  const step = async (line, expected, label) => {
    if (line !== null) await writer.write(enc.encode(`${line}\r\n`));
    const r = await reply();
    // The label, never the line: the line can hold the password.
    if (r.code !== expected) throw new Error(`Mail server refused ${label}: ${r.text}`);
  };

  try {
    await step(null, 220, 'the connection');
    await step('EHLO dhirennarola.com', 250, 'the greeting');
    await step('AUTH LOGIN', 334, 'sign-in');
    await step(b64(user), 334, 'the user name');
    await step(b64(pass), 235, 'the password');
    await step(`MAIL FROM:<${from}>`, 250, 'the sender');
    await step(`RCPT TO:<${to}>`, 250, 'the recipient');
    await step('DATA', 354, 'the mail');
    // A line that starts with a dot gets one more, so it is not read as the end.
    await step(`${raw.replace(/\r\n\./g, '\r\n..').replace(/\r\n$/, '')}\r\n.`, 250, 'the mail text');
    // The mail is accepted by now, so a failed goodbye changes nothing.
    await step('QUIT', 221, 'the goodbye').catch(() => {});
  } finally {
    await socket.close?.();
  }
}
