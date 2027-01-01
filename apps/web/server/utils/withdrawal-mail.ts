/** Texts of the two withdrawal mails; pure, so tests need no mail server. */

import type { Withdrawal } from '../../shared/schemas/withdrawal.js';

export interface MailText {
  subject: string;
  text: string;
  html: string;
}

type Language = Withdrawal['language'];

const LOCALES: Record<Language, string> = { de: 'de-DE', en: 'en-GB', fr: 'fr-FR' };

/** Date and time of receipt in German time, as § 356a (4) BGB requires them in the mail. */
export function receivedLabel(receivedAt: Date, language: Language): string {
  return new Intl.DateTimeFormat(LOCALES[language], {
    dateStyle: 'long',
    timeStyle: 'long',
    timeZone: 'Europe/Berlin',
  }).format(receivedAt);
}

const TEXTS = {
  de: {
    subject: 'Eingangsbestätigung Ihres Widerrufs',
    hello: 'Guten Tag',
    intro: 'Ihr Widerruf ist bei uns eingegangen. Diese E-Mail ist Ihre Eingangsbestätigung, bitte bewahren Sie sie auf.',
    declaration: 'Inhalt Ihrer Erklärung: Hiermit widerrufe ich den Vertrag über den Kauf der folgenden Waren.',
    order: 'Bestellnummer',
    items: 'Artikel',
    all: 'gesamte Bestellung',
    name: 'Name',
    email: 'E-Mail-Adresse',
    received: 'Eingegangen am',
    next: 'Wir melden uns mit den nächsten Schritten zur Rücksendung. Bei Fragen antworten Sie einfach auf diese E-Mail.',
    bye: 'Freundliche Grüße\nRoslett',
  },
  en: {
    subject: 'Confirmation of receipt of your withdrawal',
    hello: 'Hello',
    intro: 'We have received your withdrawal. This email is your confirmation of receipt, please keep it.',
    declaration: 'Content of your statement: I hereby withdraw from my contract of sale for the following goods.',
    order: 'Order number',
    items: 'Items',
    all: 'entire order',
    name: 'Name',
    email: 'Email address',
    received: 'Received on',
    next: 'We will contact you about the next steps for the return. If you have questions, simply reply to this email.',
    bye: 'Kind regards\nRoslett',
  },
  fr: {
    subject: 'Accusé de réception de votre rétractation',
    hello: 'Bonjour',
    intro: 'Nous avons bien reçu votre rétractation. Cet e-mail est votre accusé de réception, veuillez le conserver.',
    declaration: 'Contenu de votre déclaration : je vous notifie par la présente ma rétractation du contrat portant sur la vente des biens ci-dessous.',
    order: 'Numéro de commande',
    items: 'Articles',
    all: 'commande entière',
    name: 'Nom',
    email: 'Adresse e-mail',
    received: 'Reçue le',
    next: 'Nous vous contacterons pour les prochaines étapes du retour. Pour toute question, répondez simplement à cet e-mail.',
    bye: 'Cordialement\nRoslett',
  },
} as const;

function rows(withdrawal: Withdrawal, receivedAt: Date, language: Language): [string, string][] {
  const t = TEXTS[language];
  return [
    [t.order, withdrawal.order],
    [t.items, withdrawal.items || t.all],
    [t.name, withdrawal.name],
    [t.email, withdrawal.email],
    [t.received, receivedLabel(receivedAt, language)],
  ];
}

const plain = (pairs: [string, string][]) => pairs.map(([label, value]) => `${label}: ${value}`).join('\n');

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => ENTITIES[c] ?? c).replaceAll('\n', '<br>');

const LOGO = 'https://roslett.com/cdn/shop/files/Roslett_Logo_Keten_auf_Espresso_3000x1000_315b4c7f-c2fc-4a31-b111-c91475dec510.jpg?width=360';
const FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',sans-serif";

/** Same look as the Shopify mails: white, logo on the left, espresso as the only colour. Tables and inline styles for mail clients. */
function layout(language: Language, title: string, before: string[], pairs: [string, string][], after: string[]): string {
  const paragraph = (value: string) => `<p style="margin:0 0 16px;font-size:16px;line-height:1.5;color:#555555">${escapeHtml(value)}</p>`;
  const row = ([label, value]: [string, string]) =>
    `<tr><td style="padding:10px 16px 10px 0;border-bottom:1px solid #e5e5e5;font-size:14px;color:#777777;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td>` +
    `<td style="padding:10px 0;border-bottom:1px solid #e5e5e5;font-size:14px;color:#333333;word-break:break-word">${escapeHtml(value)}</td></tr>`;
  return [
    `<!DOCTYPE html><html lang="${language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(title)}</title></head>`,
    `<body style="margin:0;padding:0;background:#ffffff;${FONT}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 20px">`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;text-align:left;${FONT}"><tr><td>`,
    `<img src="${LOGO}" alt="Roslett" width="180" height="60" style="display:block;border:0;margin:0 0 32px">`,
    `<h1 style="margin:0 0 16px;font-size:24px;font-weight:normal;line-height:1.3;color:#333333">${escapeHtml(title)}</h1>`,
    ...before.map(paragraph),
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;border-top:2px solid #3b2a26">${pairs.map(row).join('')}</table>`,
    ...after.map(paragraph),
    `<p style="margin:32px 0 0;padding-top:16px;border-top:1px solid #e5e5e5;font-size:13px;line-height:1.5;color:#777777">Roslett, Prenzlauer Allee 7, 10405 Berlin<br><a href="mailto:info@roslett.com" style="color:#3b2a26">info@roslett.com</a></p>`,
    '</td></tr></table></td></tr></table></body></html>',
  ].join('');
}

export function customerMail(withdrawal: Withdrawal, receivedAt: Date): MailText {
  const t = TEXTS[withdrawal.language];
  const greeting = `${t.hello} ${withdrawal.name},`;
  const pairs = rows(withdrawal, receivedAt, withdrawal.language);
  return {
    subject: `${t.subject} (${withdrawal.order})`,
    text: [greeting, t.intro, t.declaration, plain(pairs), t.next, t.bye].join('\n\n'),
    html: layout(withdrawal.language, t.subject, [greeting, t.intro, t.declaration], pairs, [t.next, t.bye]),
  };
}

const SHOP_INTRO = 'Über die Seite „Vertrag widerrufen“ ist ein Widerruf eingegangen.';
const SHOP_NEXT =
  'Die Kundin oder der Kunde erhält automatisch eine Eingangsbestätigung. Bitte prüfen, ob Name und Bestellnummer zusammenpassen, und die Rücksendung klären. „Antworten“ geht direkt an die angegebene Adresse.';

export function shopMail(withdrawal: Withdrawal, receivedAt: Date): MailText {
  const subject = `Widerruf: Bestellung ${withdrawal.order}`;
  const pairs = rows(withdrawal, receivedAt, 'de');
  return {
    subject,
    text: [SHOP_INTRO, plain(pairs), SHOP_NEXT].join('\n\n'),
    html: layout('de', subject, [SHOP_INTRO], pairs, [SHOP_NEXT]),
  };
}
