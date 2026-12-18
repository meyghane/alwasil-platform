import pg from 'pg';
import {betterAuth} from 'better-auth';
import {getMigrations} from 'better-auth/db/migration';
import {pgOptions,authOptions,dbName} from '../src/lib/account-auth-options.mjs';
const arg=process.argv[2];
if(!['--plan','--apply'].includes(arg) || (arg==='--apply' && process.env.AW_ACCOUNT_AUTH_MIGRATION_CONFIRM!==dbName)) throw new Error('Use --plan first. Explicit preview DB confirmation required to apply.');
const db=new pg.Pool(pgOptions(process.env.AW_ACCOUNT_AUTH_MIGRATOR_URL));
try{
 const identity=await db.query('select current_database() as name');
 if(identity.rows[0]?.name!==dbName) throw new Error('Incorrect database');
 const options=authOptions(db,{secret:'migration-only-not-a-runtime-secret',clientId:'unused.apps.googleusercontent.com',clientSecret:'unused',emails:new Set()});
 const migrations=await getMigrations(betterAuth(options).options);
 if(arg==='--plan') process.stdout.write(await migrations.compileMigrations());
 else {await migrations.runMigrations();console.log('Preview auth schema migrated.');}
}finally{await db.end();}
