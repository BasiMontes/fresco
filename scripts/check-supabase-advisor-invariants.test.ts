import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'bun:test';
import { extractQueries, parseRows, violations } from './check-supabase-advisor-invariants';

const PAGE = readFileSync(new URL('../docs/workflows/supabase-advisor-accepted.md', import.meta.url), 'utf8');

describe('extractQueries', () => {
  test('reads each sql fence with the family heading it sits under, and drops comment lines', () => {
    const md = '## `a_family` (WARN)\n\ntext\n\n```sql\n-- a comment\nselect 1;\n```\n\n## other\n\n```sql\nselect 2;\n```\n\n```ts\nnot sql\n```\n';
    expect(extractQueries(md)).toEqual([
      { family: 'a_family', sql: 'select 1;' },
      { family: 'other', sql: 'select 2;' },
    ]);
  });

  test('the real page still yields one single-statement query per invariant', () => {
    const queries = extractQueries(PAGE);
    expect(queries.length).toBeGreaterThanOrEqual(4);
    // `supabase db query` returns only the last statement of a batch, so a block with two would hide one.
    for (const { family, sql } of queries) {
      expect(sql.split(';').filter(part => part.trim() !== ''), family).toHaveLength(1);
    }
  });

  test('the policy query excludes the recipe catalogue and the page says why', () => {
    expect(PAGE).toContain('not in (\'ingredient_product_match\', \'recipes\')');
    expect(PAGE).toContain('FRESCO-1315');
  });
});

describe('violations', () => {
  test('any row of an ordinary query is a violation (the invariant says empty)', () => {
    expect(violations([])).toEqual([]);
    expect(violations([{ policy: 'recipes.read', cmd: 'SELECT' }])).toHaveLength(1);
  });

  test('a row of only booleans is a violation only when one is true', () => {
    expect(violations([{ anon_usage: false, authenticated_usage: false }])).toEqual([]);
    expect(violations([{ anon_usage: false, authenticated_usage: true }])).toHaveLength(1);
  });
});

describe('parseRows', () => {
  test('accepts the object shape of `supabase db query -o json`, with a warning key', () => {
    expect(parseRows('{"boundary":"x","rows":[{"a":1}],"warning":"w"}')).toEqual([{ a: 1 }]);
  });

  test('accepts a bare array and text before the JSON', () => {
    expect(parseRows('note\n[{"a":1}]')).toEqual([{ a: 1 }]);
  });

  test('throws on output with no rows, so a failed dump never reads as clean', () => {
    expect(() => parseRows('error: nothing')).toThrow();
    expect(() => parseRows('{"foo":1}')).toThrow();
  });
});
