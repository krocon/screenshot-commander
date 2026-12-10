#!/usr/bin/env node
/*
 * Release notes from the commit messages, as Markdown on stdout.
 *
 *   npm run release:notes                         since the last tag (or the whole history)
 *   npm run release:notes -- <from-ref> [<to>]    a range of your own
 *
 * Commits written as Conventional Commits ("feat: …", "fix(scope): …") are grouped as
 * features, fixes and so on; all others are listed under "Other changes". Merge commits and
 * chores are left out. Nothing is written and nothing is tagged.
 */
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SECTIONS = [
  ['breaking', 'Breaking changes'],
  ['feat', 'Features'],
  ['fix', 'Bug fixes'],
  ['perf', 'Performance'],
  ['docs', 'Documentation'],
  ['other', 'Other changes'],
];

const HEADER = /^(\w+)(?:\(([^)]*)\))?(!)?:\s*(.+)$/;

/** One commit → { type, scope, subject, breaking } (type `other` if not conventional). */
export function parseCommit(subject, body = '') {
  const m = HEADER.exec(subject.trim());
  const breakingBody = /^BREAKING[ -]CHANGE:/m.test(body);
  if (!m) return { type: 'other', scope: null, subject: subject.trim(), breaking: breakingBody };
  const type = m[1].toLowerCase();
  return {
    type: ['feat', 'fix', 'perf', 'docs'].includes(type) ? type : 'other',
    rawType: type,
    scope: m[2] ?? null,
    subject: m[4],
    breaking: m[3] === '!' || breakingBody,
  };
}

/** Markdown grouped by section; chores, tests, style and CI are left out unless breaking. */
export function renderNotes(commits, title = 'Changes') {
  const groups = new Map(SECTIONS.map(([k]) => [k, []]));
  for (const c of commits) {
    const p = parseCommit(c.subject, c.body);
    const line = `- ${p.scope ? `**${p.scope}:** ` : ''}${p.subject}${c.hash ? ` (${c.hash.slice(0, 7)})` : ''}`;
    if (p.breaking) groups.get('breaking').push(line);
    if (p.type === 'other' && ['chore', 'test', 'style', 'ci', 'build'].includes(p.rawType))
      continue;
    groups.get(p.type).push(line);
  }
  const out = [`## ${title}`, ''];
  for (const [key, heading] of SECTIONS) {
    const lines = groups.get(key);
    if (lines.length) out.push(`### ${heading}`, '', ...lines, '');
  }
  if (out.length === 2) out.push('_No user-facing changes._', '');
  return out.join('\n');
}

function git(args) {
  // Without stderr: "no tag yet" is an expected answer, not a message for the reader.
  return execFileSync('git', args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
}

function main([from, to = 'HEAD']) {
  let start = from;
  if (!start) {
    try {
      start = git(['describe', '--tags', '--abbrev=0']);
    } catch {
      start = null;
    }
  }
  const range = start ? `${start}..${to}` : to;
  const raw = git(['log', '--no-merges', '--format=%H%x1f%s%x1f%b%x1e', range]);
  const commits = raw
    .split('\x1e')
    .map((r) => r.trim())
    .filter(Boolean)
    .map((r) => {
      const [hash, subject, body] = r.split('\x1f');
      return { hash, subject, body };
    });
  process.stdout.write(renderNotes(commits, start ? `Changes since ${start}` : 'Changes'));
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = main(process.argv.slice(2));
}
