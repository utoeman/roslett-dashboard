import { describe, expect, it } from 'vitest';
import { customerMail, receivedLabel, shopMail } from '../server/utils/withdrawal-mail';
import { withdrawalSchema } from '../shared/schemas/withdrawal';

const input = { name: 'Erika Beispiel', order: '#1001', email: 'erika@example.com', language: 'de' };
const receivedAt = new Date('2027-01-12T13:05:09Z');

describe('Widerruf: Eingaben', () => {
  it('nimmt eine Erklärung ohne Artikel an (ganze Bestellung)', () => {
    expect(withdrawalSchema.parse(input)).toMatchObject({ order: '#1001', items: '', website: '' });
  });

  it('verlangt Name, Bestellnummer und gültige E-Mail-Adresse', () => {
    for (const field of ['name', 'order', 'email']) {
      expect(withdrawalSchema.safeParse({ ...input, [field]: ' ' }).success).toBe(false);
    }
    expect(withdrawalSchema.safeParse({ ...input, email: 'erika' }).success).toBe(false);
  });

  it('lehnt Links und Zeilenumbrüche ab, damit niemand darüber Spam verschickt', () => {
    expect(withdrawalSchema.safeParse({ ...input, name: 'www.spam.example' }).success).toBe(false);
    expect(withdrawalSchema.safeParse({ ...input, items: 'https://spam.example' }).success).toBe(false);
    expect(withdrawalSchema.safeParse({ ...input, order: '1\nBcc: a@example.com' }).success).toBe(false);
  });

  it('fällt bei unbekannter Sprache auf Deutsch zurück', () => {
    expect(withdrawalSchema.parse({ ...input, language: 'es' }).language).toBe('de');
  });
});

describe('Widerruf: E-Mails', () => {
  const withdrawal = withdrawalSchema.parse(input);

  it('bestätigt Inhalt, Datum und Uhrzeit des Eingangs in deutscher Zeit', () => {
    const { subject, text } = customerMail(withdrawal, receivedAt);
    expect(subject).toBe('Eingangsbestätigung Ihres Widerrufs (#1001)');
    for (const part of ['Erika Beispiel', '#1001', 'erika@example.com', 'gesamte Bestellung', '12. Januar 2027', '14:05:09']) {
      expect(text).toContain(part);
    }
  });

  it('schreibt in der Sprache des Shops', () => {
    expect(customerMail({ ...withdrawal, language: 'en' }, receivedAt).text).toContain('entire order');
    expect(customerMail({ ...withdrawal, language: 'fr' }, receivedAt).text).toContain('commande entière');
  });

  it('nennt dem Shop die widerrufenen Artikel', () => {
    const mail = shopMail({ ...withdrawal, items: 'Kissenbezug RIPPLE' }, receivedAt);
    expect(mail.subject).toBe('Widerruf: Bestellung #1001');
    expect(mail.text).toContain('Kissenbezug RIPPLE');
    expect(mail.text).toContain(receivedLabel(receivedAt, 'de'));
  });

  it('zeigt dieselben Angaben gestaltet und maskiert HTML aus den Eingaben', () => {
    const { html } = customerMail({ ...withdrawal, name: '<b>Erika</b>', items: 'A & "B"' }, receivedAt);
    for (const part of ['alt="Roslett"', '#1001', '12. Januar 2027', '14:05:09', '&lt;b&gt;Erika&lt;/b&gt;', 'A &amp; &quot;B&quot;']) {
      expect(html).toContain(part);
    }
    expect(html).not.toContain('<b>Erika');
  });
});
