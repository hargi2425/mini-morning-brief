import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseCsv } from './parse';

const header = 'date,symbol,name,sector,open,high,low,close,volume';
const good = '2026-12-01,ABC,Abc Ltd,IT,100,110,90,105,1000';
const csv = (...rows: string[]) => parseCsv([header, ...rows].join('\n'));

describe('parseCsv', () => {
  it.each([
    ['impossible date', '2026-02-30,ABC,Abc Ltd,IT,100,110,90,105,1000'],
    ['missing volume', '2026-12-01,ABC,Abc Ltd,IT,100,110,90,105,'],
    ['negative close', '2026-12-01,ABC,Abc Ltd,IT,100,110,90,-5,1000'],
    ['high below close', '2026-12-01,ABC,Abc Ltd,IT,100,101,90,105,1000'],
    ['low above open', '2026-12-01,ABC,Abc Ltd,IT,100,110,101,105,1000'],
    ['missing column', '2026-12-01,ABC,Abc Ltd,IT,100,110,90,105'],
  ])('rejects %s with its line number', (_name, row) => {
    const result = csv(row);
    expect(result.rows).toHaveLength(0);
    expect(result.rejected[0]?.line).toBe(2);
  });

  it('rejects a badly quoted line without losing the others', () => {
    const result = csv('2026-12-02,ABC,"Abc Ltd,IT,100,110,90,105,1000', good);
    expect(result.rows).toHaveLength(1);
    expect(result.rejected).toEqual([{ line: 2, reason: 'malformed quoting' }]);
  });

  it('keeps the first of identical rows', () => {
    const result = csv(good, good.replace(',105,', ',105.00,'));
    expect(result.rows).toHaveLength(1);
    expect(result.duplicates).toEqual([{ line: 3, reason: 'identical to line 2' }]);
  });

  it('rejects every row in a conflict', () => {
    const result = csv(good, good.replace(',105,', ',106,'));
    expect(result.rows).toHaveLength(0);
    expect(result.rejected.map((row) => row.line)).toEqual([2, 3]);
  });

  it('keeps a valid row when its duplicate is broken', () => {
    expect(csv(good.replace(',1000', ','), good).rows).toHaveLength(1);
  });

  it('stops on a wrong header', () => {
    expect(() => parseCsv('a,b\n1,2')).toThrow('CSV header');
  });

  it('handles the sample file', () => {
    const file = readFileSync(join(__dirname, '../../../../data/market_data.csv'), 'utf8');
    const result = parseCsv(file);
    expect(result.totalRows).toBe(445);
    expect(result.rows).toHaveLength(441);
    expect(result.duplicates.map((row) => row.line)).toEqual([153]);
    expect(result.rejected.map((row) => row.line)).toEqual([145, 322, 395]);
  });
});
