// Execute only through an explicitly configured isolated staging worker.
// The injected adapters determine whether side effects are real or mocked.
// One pass is bounded; caller schedules and retries failed jobs without PII.
export async function runNewsletterOutbox({service,store,mailer,sheets,limit=20}){
  const result={delivered:0,duplicate:0,stale:0,expired:0,failed:0};
  for(const job of await store.jobs(limit)){
    try{
      const status=await service.deliver(job,{mailer,sheets});
      result[status]++;
    }catch{result.failed++;}
  }
  return result;
}
