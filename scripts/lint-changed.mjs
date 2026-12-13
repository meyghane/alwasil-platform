import { execFileSync } from 'node:child_process';
import { ESLint } from 'eslint';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const requestedBase = process.env.LINT_BASE;
if (requestedBase && !/^[0-9a-f]{40}$/i.test(requestedBase)) {
  throw new Error('LINT_BASE must be a Git commit SHA');
}
const base = requestedBase && !/^0+$/.test(requestedBase) ? requestedBase : git('rev-parse', 'HEAD^').trim();
const tracked = git('diff', '--name-only', '-z', '--diff-filter=ACMRT', base, '--');
const untracked = git('ls-files', '--others', '--exclude-standard', '-z');
const paths = [...new Set((tracked + untracked).split('\0'))].filter(path => /\.(?:[cm]?js|jsx|[cm]?ts|tsx)$/i.test(path));
const eslint = new ESLint();
const files = (await Promise.all(paths.map(async path => await eslint.isPathIgnored(path) ? null : path))).filter(Boolean);
if (!files.length) {
  console.log('No changed JavaScript or TypeScript to lint.');
} else {
  const results = await eslint.lintFiles(files);
  const output = (await eslint.loadFormatter('stylish')).format(results);
  if (output) console.log(output);
  if (results.some(result => result.errorCount || result.fatalErrorCount)) process.exitCode = 1;
}
