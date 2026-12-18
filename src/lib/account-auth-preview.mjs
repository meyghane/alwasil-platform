import 'server-only';
import {betterAuth} from 'better-auth';
import pg from 'pg';
import {authOptions,readConfig} from './account-auth-options.mjs';
let instance;
export function getPreviewAccountAuth(requestOrigin) {
 const config = readConfig(process.env,requestOrigin);
 if (!config) return null;
 if(!instance) instance=betterAuth(authOptions(new pg.Pool(config.pool),config));
 return {auth:instance,emails:config.emails};
}
