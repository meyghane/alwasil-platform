export const origin = 'https://alwasil-platform-git-feat-mon-espace-particulier-meyghane.vercel.app';
export const basePath = '/api/account-auth';
export const dbName = 'alwasil_account_preview';
export const safeHeaders = { 'cache-control': 'private, no-store', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex, nofollow' };
export function verifiedAllowed(user, emailSet) {
 return user?.emailVerified === true && typeof user.email === 'string' && emailSet.has(user.email.trim().toLowerCase());
}
export function pgOptions(raw) {
 const u = new URL(raw);
 if (!['postgres:', 'postgresql:'].includes(u.protocol) || u.pathname !== '/' + dbName || !u.username || !u.password || u.hash ||
     [...u.searchParams.keys()].some(key => key !== 'sslmode') ||
     (u.searchParams.has('sslmode') && u.searchParams.get('sslmode') !== 'verify-full')) throw new Error('Dedicated TLS preview database required');
 u.search = '';
 return { connectionString: u.toString(), ssl: { rejectUnauthorized: true }, max: 2, connectionTimeoutMillis: 5000, idleTimeoutMillis: 10000 };
}
export function readConfig(env, requestOrigin) {
 if(env.VERCEL_ENV !== 'preview' || env.AW_ACCOUNT_AUTH_ENABLED !== '1' || requestOrigin !== origin) return null;
 const secret=env.AW_ACCOUNT_AUTH_SECRET, clientId=env.AW_ACCOUNT_AUTH_GOOGLE_CLIENT_ID, clientSecret=env.AW_ACCOUNT_AUTH_GOOGLE_CLIENT_SECRET;
 const emails=new Set((env.AW_ACCOUNT_AUTH_ALLOWED_EMAILS || '').split(',').map(s=>s.trim().toLowerCase()).filter(Boolean));
 if(!secret || secret.length<32 || !clientId?.endsWith('.apps.googleusercontent.com') || !clientSecret ||
    !emails.size || [...emails].some(e=>!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))) return null;
 try { return {secret,clientId,clientSecret,emails,pool:pgOptions(env.AW_ACCOUNT_AUTH_DATABASE_URL)}; } catch { return null; }
}
export function authOptions(database, config) {
 return {
  database, baseURL:origin, basePath, secret:config.secret, trustedOrigins:[origin],
  advanced:{ useSecureCookies:true,cookiePrefix:'aw_preview_account' },
  emailAndPassword:{enabled:false}, user:{ changeEmail:{enabled:false} },
  account:{ accountLinking:{enabled:false}, updateAccountOnSignIn:false, encryptOAuthTokens:true, storeAccountCookie:false, storeStateStrategy:'database' },
  session:{ expiresIn:86400,cookieCache:{enabled:false} },
  socialProviders:{ google:{clientId:config.clientId,clientSecret:config.clientSecret,prompt:'select_account',accessType:'online',disableDefaultScope:true,scope:['openid','email'],includeGrantedScopes:false,mapProfileToUser:()=>({name:'Compte de test Al-Wasil',image:null})} },
  databaseHooks:{
    user:{create:{before:async user=>verifiedAllowed(user,config.emails)?{data:{...user,name:'Compte de test Al-Wasil',image:null}}:false}},
    account:{create:{before:async account=>account.providerId==='google'?{data:{...account,accessToken:null,refreshToken:null,idToken:null,accessTokenExpiresAt:null,refreshTokenExpiresAt:null,scope:null,password:null}}:false}}
  }
 };
}
