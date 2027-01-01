import { z } from 'zod';

/**
 * Withdrawal form of the shop (§ 356a BGB). The confirmation mail goes to an
 * address anyone can type in, so links are refused: it must not carry spam.
 */

const LINK = /https?:|www\.|:\/\//i;

const line = (max: number, missing: string) =>
  z
    .string()
    .trim()
    .min(1, missing)
    .max(max, `Höchstens ${max} Zeichen.`)
    .refine((value) => !/[\r\n]/.test(value), 'Bitte nur eine Zeile.')
    .refine((value) => !LINK.test(value), 'Bitte ohne Links.');

export const withdrawalSchema = z.object({
  name: line(100, 'Bitte Ihren Namen angeben.'),
  order: line(60, 'Bitte Ihre Bestellnummer angeben.'),
  email: z.email('Bitte eine gültige E-Mail-Adresse angeben.').max(200),
  /** Empty = the whole order. */
  items: z
    .string()
    .trim()
    .max(500, 'Höchstens 500 Zeichen.')
    .refine((value) => !LINK.test(value), 'Bitte ohne Links.')
    .default(''),
  language: z.enum(['de', 'en', 'fr']).catch('de'),
  /** Honeypot: people never see the field. */
  website: z.string().max(200).default(''),
});

export type Withdrawal = z.infer<typeof withdrawalSchema>;
