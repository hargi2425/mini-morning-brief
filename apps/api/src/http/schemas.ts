import { z } from 'zod';
import { isIsoDate } from '../dates';

const symbol = z
  .string('symbol is required')
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{1,20}$/, 'symbol must be 1-20 letters or digits');

export const symbolSchema = z.object({ symbol }, 'Request body must be a JSON object');

export const briefQuerySchema = z.object({
  date: z
    .string('date must be given once')
    .refine(isIsoDate, 'date must be a real date in YYYY-MM-DD format')
    .optional(),
});
