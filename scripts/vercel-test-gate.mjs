import { readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const files = readdirSync('scripts').filter(name => name.endsWith('.test.ts')).sort().map(name => 'scripts/' + name);
if (files.length === 0) { console.error('Aucun test trouvé : déploiement bloqué.'); process.exit(1); }
const env = { NODE_ENV: 'test', TZ: 'UTC', CI: 'true' };
for (const key of ['PATH', 'HOME', 'TMPDIR', 'SystemRoot']) if (process.env[key]) env[key] = process.env[key];
const run = spawnSync(process.execPath, ['--import', 'tsx', '--test', ...files], { env, stdio: 'inherit', timeout: 120000 });
if (run.error) console.error('Contrôle de déploiement interrompu :', run.error.message);
process.exit(run.status ?? 1);
