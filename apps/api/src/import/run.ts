import { readFile } from 'node:fs/promises';
import { loadEnv } from '../config/env';
import { createPrisma } from '../db';
import { parseCsv } from './parse';
import { saveRows } from './save';

async function main() {
  const path = process.argv[2];
  if (!path) throw new Error('Usage: npm run db:import -- <path-to-csv>');

  const parsed = parseCsv(await readFile(path, 'utf8'));
  const prisma = createPrisma(loadEnv().DATABASE_URL);
  try {
    const saved = await saveRows(prisma, parsed.rows);
    const rejected = [...parsed.rejected, ...saved.conflicts];
    for (const row of parsed.duplicates) console.warn(`Line ${row.line} duplicate: ${row.reason}`);
    for (const row of rejected) console.warn(`Line ${row.line} rejected: ${row.reason}`);
    console.log('\nImport summary');
    console.table({
      'Rows read': parsed.totalRows,
      Valid: parsed.rows.length - saved.conflicts.length,
      Inserted: saved.inserted,
      'Already stored': saved.unchanged,
      'Duplicates in file': parsed.duplicates.length,
      Rejected: rejected.length,
    });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
