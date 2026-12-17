import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SMTPServer } from 'smtp-server';
import { mail } from '../src/services/mail.js';

test('Nodemailer delivers verification email to local SMTP server', async () => {
  let received = '';
  let recipient;

  const server = new SMTPServer({
    disabledCommands: ['AUTH', 'STARTTLS'],
    logger: false,

    onData(stream, session, callback) {
      recipient = session.envelope.rcptTo[0].address;

      stream.setEncoding('utf8');

      stream.on('data', chunk => {
        received += chunk;
      });

      stream.on('end', () => callback());
      stream.on('error', callback);
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);

    server.listen(
      1025,
      '127.0.0.1',
      resolve
    );
  });

  try {
    await mail.send(
      'fixture@example.com',
      '123456'
    );

    assert.equal(
      recipient,
      'fixture@example.com'
    );

    assert.ok(
      received.includes('Verify your ResolveAI account')
    );

    assert.ok(received.includes('123456'));

    assert.ok(
      received.includes('five minutes')
    );
  } finally {
    await new Promise(resolve => {
      server.close(resolve);
    });
  }
});
