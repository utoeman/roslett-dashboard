import { createTransport } from 'nodemailer';
import { withdrawalSchema } from '../../../shared/schemas/withdrawal.js';
import { LoginAttempts } from '../../utils/login-attempts.js';
import { readJsonBody } from '../../utils/validation.js';
import { customerMail, receivedLabel, shopMail } from '../../utils/withdrawal-mail.js';

/**
 * Withdrawal button of the shop (G44): takes the statement and mails it to the
 * shop and, as the receipt § 356a (4) BGB asks for, to the customer. Public,
 * nothing is stored (C4).
 */

const SHOP_ORIGINS = ['https://roslett.com', 'https://www.roslett.com'];

// Lives as long as the server instance; five statements per address in 15 minutes.
const attempts = new LoginAttempts();

export default defineEventHandler(async (event) => {
  if (handleCors(event, { origin: SHOP_ORIGINS, methods: ['POST'], allowHeaders: ['content-type'] })) return;
  if (event.method !== 'POST') {
    throw createError({ statusCode: 405, statusMessage: 'Nicht erlaubt', data: { fehler: 'Nur POST.' } });
  }
  if (!SHOP_ORIGINS.includes(getHeader(event, 'origin') ?? '')) {
    throw createError({ statusCode: 403, statusMessage: 'Nicht erlaubt', data: { fehler: 'Nur aus dem Shop erreichbar.' } });
  }

  const withdrawal = await readJsonBody(event, withdrawalSchema);
  const now = new Date();
  const receivedAt = receivedLabel(now, withdrawal.language);
  if (withdrawal.website) return { receivedAt, confirmationSent: true };

  const ip = getHeader(event, 'x-nf-client-connection-ip') ?? getRequestIP(event) ?? 'unbekannt';
  if (attempts.isBlocked(ip, now.getTime())) {
    throw createError({ statusCode: 429, statusMessage: 'Zu viele Anfragen', data: { fehler: 'Bitte per E-Mail widerrufen.' } });
  }
  attempts.recordFailure(ip, now.getTime());

  const { host, port, user, password } = useRuntimeConfig(event).mail;
  if (!user || !password) {
    throw createError({ statusCode: 503, statusMessage: 'Nicht eingerichtet', data: { fehler: 'Der Mailversand ist nicht eingerichtet.' } });
  }
  const transport = createTransport({
    host,
    port: Number(port),
    secure: Number(port) === 465,
    auth: { user, pass: password },
    connectionTimeout: 8000,
    socketTimeout: 8000,
  });
  const from = { name: 'Roslett', address: user };

  // The shop's copy first: without it the withdrawal has not arrived, and the page must say so.
  await transport.sendMail({ from, to: user, replyTo: withdrawal.email, ...shopMail(withdrawal, now) });
  try {
    await transport.sendMail({ from, to: withdrawal.email, ...customerMail(withdrawal, now) });
    return { receivedAt, confirmationSent: true };
  } catch (error) {
    console.error('Withdrawal receipt not sent:', error instanceof Error ? error.message : 'unknown');
    return { receivedAt, confirmationSent: false };
  }
});
