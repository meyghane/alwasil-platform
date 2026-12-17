const test = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const path = require('node:path');
for (const [mode, code, result, status] of [
  ['config',1,'config_missing'],['network',1,'network_error'],['401',1,'http_error',401],['409',1,'http_error',409],['503',1,'http_error',503],
  ['invalid',1,'invalid_json'],['null',1,'invalid_report'],['report',1,'report_error'],['badcount',1,'invalid_report'],
  ['duplicate',0,'déjà revendiquée'],['success',0,'{"found":4,"added":1,"published":1,"duplicates":3}']
]) test(mode, () => {
  const p = spawnSync(process.execPath, ['--experimental-transform-types','--require',path.join(__dirname,'mock.cjs'),path.join(__dirname,'../src/index.ts')],{encoding:'utf8',env:{...process.env,NODE_NO_WARNINGS:'1',TEST_MODE:mode,CRON_SECRET:mode==='config'?'':'PRIVATE_SHOULD_NOT_APPEAR'}});
  assert.equal(p.status,code,p.stderr);
  assert.ok((p.stderr+p.stdout).includes(result),p.stderr+p.stdout);
  assert.doesNotMatch(p.stderr+p.stdout,/PRIVATE_SHOULD_NOT_APPEAR/);
  if(status) assert.equal(JSON.parse(p.stderr).status,status);
});
