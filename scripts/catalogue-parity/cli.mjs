import {readFileSync} from 'node:fs';
import {compareCatalogue} from './compare.mjs';
const file=process.argv[2];
if(!file) throw new Error('Usage: node scripts/catalogue-parity/cli.mjs local-input.json');
const result=compareCatalogue(JSON.parse(readFileSync(file,'utf8')));
console.log(JSON.stringify(result,null,2));
if(!result.allActiveVerified) process.exitCode=1;
