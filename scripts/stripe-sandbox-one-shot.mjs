// One-shot isolated Stripe sandbox probe. Never run in production.
const KEY=process.env.STRIPE_SECRET_KEY||'', PLATFORM='acct_1UqGK3BfOJQheInA',MARK='aw-institut-demo-v1';
if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='feat/institut-paiement-sandbox'||process.env.AW_STRIPE_SANDBOX_RUN_ONCE!=='aw-account-token-20261224'||!/^sk_test_[A-Za-z0-9]+$/.test(KEY)){console.log('AW_STRIPE_PROBE_DISABLED');process.exit(0);}
const version='2026-12-16.endive';
const PK=process.env.STRIPE_PUBLISHABLE_KEY||'';
if(!/^pk_test_[A-Za-z0-9]+$/.test(PK)){console.log('AW_STRIPE_PROBE blocked invalid_or_missing_publishable_test_key');process.exit(0);}
async function createToken(){const r=await fetch('https://api.stripe.com/v2/core/account_tokens',{method:'POST',headers:{Authorization:'Bearer '+PK,'Stripe-Version':version,'Content-Type':'application/json'},body:JSON.stringify({display_name:'Institut Démo Al-Wasil'}),redirect:'error',signal:AbortSignal.timeout(15000)});const t=await r.json().catch(()=>null);if(!r.ok||!t){const code=t?.error?.code;console.log('AW_STRIPE_PROBE account_token code '+(typeof code==='string'&&/^[a-z0-9_]{1,100}$/.test(code)?code:'http_'+r.status));throw Error('account_token_creation_failed');}if(t.livemode!==false||t.used!==false||!/^accttok_[A-Za-z0-9]+$/.test(t.id))throw Error('account_token_unverified');console.log('AW_STRIPE_PROBE account token verified test mode');return t.id;}
async function req(path,body,account,idem){
 const label=path.startsWith('/v2/core/accounts?')?'account_list':path==='/v2/core/accounts'?'account_create':path==='/v1/account'?'platform_account':path==='/v1/balance'?'platform_balance':'other';
 const headers={Authorization:'Bearer '+KEY,'Stripe-Version':version}; if(account)headers['Stripe-Account']=account;if(idem)headers['Idempotency-Key']=idem;
 if(body)headers['Content-Type']=body instanceof URLSearchParams?'application/x-www-form-urlencoded':'application/json';
 let r;try{r=await fetch('https://api.stripe.com'+path,{method:body?'POST':'GET',headers,body:body?(body instanceof URLSearchParams?body:JSON.stringify(body)):undefined,redirect:'error',signal:AbortSignal.timeout(15000)});}catch{throw Error('network_error');}
 let data=await r.json().catch(()=>null);
 if(!r.ok||!data){let code=data?.error?.code;const safe=typeof code==='string'&&/^[a-z0-9_]{1,100}$/.test(code)?code:'http_'+r.status;const fields=new Set(['closed','limit','page','applied_configurations','display_name','identity','identity.country','configuration','configuration.merchant','defaults','dashboard','metadata','include','account_token']);const param=data?.error?.param;console.log('AW_STRIPE_PROBE stage '+label+' code '+safe+' param '+(fields.has(param)?param:'not_returned_or_unlisted'));throw Error(safe);}
 if(data.livemode===true)throw Error('live_response');
 return data;
}
async function guard(){let a=await req('/v1/account'),b=await req('/v1/balance');if(a.id!==PLATFORM||b.livemode!==false)throw Error('wrong_platform_or_mode');}
function safeId(id,prefix){if(typeof id!=='string'||!new RegExp('^'+prefix+'[A-Za-z0-9]+$').test(id))throw Error('invalid_id');return id;}
try{
 await guard();console.log('AW_STRIPE_PROBE platform verified livemode=false');
 let list=await req('/v2/core/accounts?limit=20');if(!Array.isArray(list.data)||list.next_page_url||list.data.some(a=>a.livemode!==false))throw Error('account_list_unverified');
 let entries=list.data.filter(a=>a.metadata?.aw_demo===MARK);if(entries.length>1)throw Error('duplicate_demo_accounts');
 let acct=entries[0];
 if(!acct){await guard();const token=await createToken();await guard();acct=await req('/v2/core/accounts',{account_token:token,identity:{country:'FR'},configuration:{merchant:{capabilities:{card_payments:{requested:true}}}},defaults:{responsibilities:{fees_collector:'stripe',losses_collector:'stripe'}},dashboard:'full',metadata:{aw_demo:MARK},include:['configuration.merchant','identity','defaults']},undefined,'aw-institut-demo-account-token-v1');}
 let id=safeId(acct.id,'acct_');if(id===PLATFORM||acct.livemode!==false||acct.metadata?.aw_demo!==MARK)throw Error('demo_account_unverified');
 acct=await req('/v2/core/accounts/'+id+'?include[]=configuration.merchant&include[]=identity&include[]=defaults');
 if(acct.id!==id||acct.livemode!==false||acct.metadata?.aw_demo!==MARK||acct.identity?.country!=='FR'||acct.dashboard!=='full'||acct.defaults?.responsibilities?.fees_collector!=='stripe'||acct.defaults?.responsibilities?.losses_collector!=='stripe')throw Error('demo_account_unverified');
 let legacy=await req('/v1/accounts/'+id);console.log('AW_STRIPE_PROBE demo '+id+' charges_enabled='+String(legacy.charges_enabled===true));
 if(legacy.id!==id||legacy.charges_enabled!==true||acct.configuration?.merchant?.capabilities?.card_payments?.status!=='active')throw Error('stripe_hosted_onboarding_required');
 let intents=await req('/v1/payment_intents?limit=100',undefined,id);if(!Array.isArray(intents.data)||intents.has_more||intents.data.some(x=>x.livemode!==false))throw Error('intent_list_unverified');
 let matches=intents.data.filter(x=>x.metadata?.aw_probe==='aw-one-shot-20261224');if(matches.length>1)throw Error('duplicate_probe_intents');
 let pi=matches[0];
 if(!pi){await guard();pi=await req('/v1/payment_intents',new URLSearchParams({amount:'10000',currency:'eur',application_fee_amount:'500',payment_method:'pm_card_visa','payment_method_types[0]':'card',confirm:'true','metadata[aw_probe]':'aw-one-shot-20261224'}),id,'aw-one-shot-payment-20261224');}
 if(pi.livemode!==false||pi.amount!==10000||pi.currency!=='eur'||pi.application_fee_amount!==500||pi.status!=='succeeded')throw Error('payment_not_succeeded');
 const charge=await req('/v1/charges/'+safeId(pi.latest_charge,'ch_'),undefined,id);
 if(charge.livemode!==false||charge.amount!==10000||charge.paid!==true||!charge.application_fee)throw Error('charge_or_fee_unverified');
 const fee=await req('/v1/application_fees/'+safeId(charge.application_fee,'fee_'));
 if(fee.livemode!==false||fee.amount!==500||fee.currency!=='eur'||fee.account!==id)throw Error('fee_unverified');
 console.log('AW_STRIPE_PROBE verified test payment '+safeId(pi.id,'pi_')+' application fee '+safeId(fee.id,'fee_')+' EUR 5 amount EUR 100 livemode=false');
}catch(e){console.log('AW_STRIPE_PROBE blocked '+(/^[a-z0-9_]{1,100}$/.test(e?.message||'')?e.message:'unexpected_error')); }
