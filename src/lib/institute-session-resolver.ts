import type {VerifiedServerSession} from './institute-workspace-lab';
// Provider API intended to wrap auth.api.getSession({headers}) from Better Auth.
// This accepts server-verified session data, NOT payload identity or browser flags.
// Reviewer role comes from a distinct server-verified entitlement lookup.
type ProviderSession={user?:{id?:unknown,email?:unknown,emailVerified?:unknown};session?:{expiresAt?:unknown}};
export function instituteSessionResolver(provider:(headers:Headers)=>Promise<ProviderSession|null>,reviewer:(subject:string)=>Promise<boolean>=async()=>false){
 return async(request:Request):Promise<VerifiedServerSession|null>=>{
  const data=await provider(request.headers);
  const u=data?.user;
  if(!u||u.emailVerified!==true||typeof u.id!=='string'||!u.id||u.id.length>256||typeof u.email!=='string'||u.email.length>320||!u.email.includes('@'))return null;
  const expiry=data?.session?.expiresAt;
  if(!(expiry instanceof Date||typeof expiry==='string'))return null;
  const time=new Date(expiry).getTime();if(!Number.isFinite(time)||time<=Date.now())return null;
  return {subject:u.id,email:u.email.trim().toLowerCase(),emailVerified:true,role:await reviewer(u.id)?'reviewer':'member'};
 };
}
