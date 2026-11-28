/**
 * FRESCO-1219: run 45959729562 could not start the local database ("failed to bind host port
 * 0.0.0.0:54322/tcp: address already in use"). The Supabase ports sit inside the Linux ephemeral range, so the
 * runner may hand one to an outgoing connection before the stack asks for it (the likely cause, not proven).
 * Every job that starts the stack reserves those ports first.
 */
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, test } from 'bun:test';
import { parse } from 'yaml';

interface Step { name?: string, run?: string }
interface Workflow { jobs: Record<string, { steps?: Step[] }> }

const ROOT = resolve(import.meta.dir, '..');
/** The default lower bound of `net.ipv4.ip_local_port_range`: ports below it are never handed out on their own. */
const EPHEMERAL_FLOOR = 32768;

const workflow = parse(readFileSync(join(ROOT, '.github', 'workflows', 'pr-check.yml'), 'utf8')) as Workflow;
const stackJobs = Object.entries(workflow.jobs)
  .filter(([, job]) => job.steps?.some(step => step.run?.includes('supabase start')));

const stackPorts = readFileSync(join(ROOT, 'supabase', 'config.toml'), 'utf8')
  .split('\n')
  .flatMap((line) => {
    const match = /^\s*(?:\w+_)?port\s*=\s*(\d+)/.exec(line);
    return match ? [Number(match[1])] : [];
  });

describe('Supabase ports reserved in CI', () => {
  test('the workflow still has jobs that start the stack', () => {
    expect(stackJobs.map(([name]) => name).length).toBeGreaterThanOrEqual(2);
  });

  test.each(stackJobs)('%s reserves every ephemeral-range port of config.toml before starting the stack', (_name, job) => {
    const steps = job.steps ?? [];
    const reserveAt = steps.findIndex(step => step.run?.includes('net.ipv4.ip_local_reserved_ports='));
    const startAt = steps.findIndex(step => step.run?.includes('supabase start'));
    expect(reserveAt).toBeGreaterThanOrEqual(0);
    expect(reserveAt).toBeLessThan(startAt);

    const range = /ip_local_reserved_ports=(\d+)-(\d+)/.exec(steps[reserveAt].run ?? '');
    expect(range).not.toBeNull();
    const [from, to] = [Number(range![1]), Number(range![2])];
    const exposed = stackPorts.filter(port => port >= EPHEMERAL_FLOOR);
    expect(exposed.length).toBeGreaterThan(0);
    expect(exposed.filter(port => port < from || port > to)).toEqual([]);
  });
});
