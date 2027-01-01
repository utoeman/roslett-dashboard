/** Texts of the two withdrawal mails; pure, so tests need no mail server. */

import type { Withdrawal } from '../../shared/schemas/withdrawal.js';

export interface MailText {
  subject: string;
  text: string;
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

function details(withdrawal: Withdrawal, receivedAt: Date, language: Language): string {
  const t = TEXTS[language];
  return [
    `${t.order}: ${withdrawal.order}`,
    `${t.items}: ${withdrawal.items || t.all}`,
    `${t.name}: ${withdrawal.name}`,
    `${t.email}: ${withdrawal.email}`,
    `${t.received}: ${receivedLabel(receivedAt, language)}`,
  ].join('\n');
}

export function customerMail(withdrawal: Withdrawal, receivedAt: Date): MailText {
  const t = TEXTS[withdrawal.language];
  return {
    subject: `${t.subject} (${withdrawal.order})`,
    text: [
      `${t.hello} ${withdrawal.name},`,
      t.intro,
      t.declaration,
      details(withdrawal, receivedAt, withdrawal.language),
      t.next,
      t.bye,
    ].join('\n\n'),
  };
}

export function shopMail(withdrawal: Withdrawal, receivedAt: Date): MailText {
  return {
    subject: `Widerruf: Bestellung ${withdrawal.order}`,
    text: [
      'Über die Seite „Vertrag widerrufen“ ist ein Widerruf eingegangen.',
      details(withdrawal, receivedAt, 'de'),
      'Die Kundin oder der Kunde erhält automatisch eine Eingangsbestätigung. Bitte prüfen, ob Name und Bestellnummer zusammenpassen, und die Rücksendung klären. „Antworten“ geht direkt an die angegebene Adresse.',
    ].join('\n\n'),
  };
}
