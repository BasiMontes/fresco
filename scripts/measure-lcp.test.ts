import { describe, expect, test } from 'bun:test';
import { median, summaryMarkdown } from './measure-lcp';

describe('summaryMarkdown', () => {
  // The five runs of audit 15 (F8) on fresco-pre: one cold start, four warm ones.
  const samples = [2076, 832, 652, 760, 688];
  const summary = summaryMarkdown(samples, 2500, 'https://fresco-pre.vercel.app/');

  test('shows the first run next to the median, each as a share of the budget', () => {
    expect(summary).toContain('| First run (includes the cold start of the deployment) | 2076 ms | 83 % |');
    expect(summary).toContain('| Median of 5 cold runs (decides pass or fail) | 760 ms | 30 % |');
  });

  test('names the url and the budget and lists every run', () => {
    expect(summary).toContain('### LCP of https://fresco-pre.vercel.app/');
    expect(summary).toContain('| Budget | 2500 ms | 100 % |');
    expect(summary).toContain('All runs: 2076, 832, 652, 760, 688 ms.');
  });

  test('takes the first run in the order they ran, not the lowest', () => {
    expect(summaryMarkdown([900, 700, 800], 2500, 'u')).toContain('| 900 ms | 36 % |');
  });

  test('a first run above the budget is shown as over 100 %', () => {
    expect(summaryMarkdown([3000, 700, 800], 2500, 'u')).toContain('| 3000 ms | 120 % |');
  });
});

describe('median', () => {
  test('returns the middle value of an odd-length list', () => {
    expect(median([760, 628, 676, 680, 672])).toBe(676);
  });

  test('averages the two middle values of an even-length list', () => {
    expect(median([100, 200, 300, 400])).toBe(250);
  });

  test('does not depend on input order and does not mutate it', () => {
    const input = [3, 1, 2];
    expect(median(input)).toBe(2);
    expect(input).toEqual([3, 1, 2]);
  });

  test('a single outlier does not move the median', () => {
    expect(median([650, 660, 670, 5000, 680])).toBe(670);
  });
});
