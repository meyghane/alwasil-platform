// PostgreSQL pool contract: connect() -> client.query(sql, params), release().
const millis=value=>value==null?null:new Date(value).getTime();
const date=value=>value==null?null:new Date(value).toISOString();
const rowData=row=>row?{revision:row.revision,sealed:row.unsubscribe_sealed,record:{id:row.id,key:{email:row.email,list:row.list,scope:row.scope},status:row.status,consentVersion:row.consent_version,source:row.source,requestedAt:millis(row.requested_at),confirmedAt:millis(row.confirmed_at),unsubscribedAt:millis(row.unsubscribed_at),confirmHash:row.confirm_hash,confirmExpiresAt:millis(row.confirm_expires_at),unsubscribeHash:row.unsubscribe_hash}}:null;
export function postgresNewsletterStore(pool){
  return {
    async transact(work){
      const c=await pool.connect();
      const q=(sql,args=[])=>c.query(sql,args);
      const tx={
        async lockKey(key){
          // The contact lock serializes concurrent first requests for the same
          // email; the membership lock coordinates confirmation and delivery.
          await q('INSERT INTO newsletter_contacts(email) VALUES ($1) ON CONFLICT DO NOTHING',[key.email]);
          await q('SELECT email FROM newsletter_contacts WHERE email=$1 FOR UPDATE',[key.email]);
          const r=await q('SELECT * FROM newsletter_memberships WHERE email=$1 AND list=$2 AND scope=$3 FOR UPDATE',[key.email,key.list,key.scope]);
          return rowData(r.rows[0]);
        },
        async lockId(id){
          const r=await q('SELECT * FROM newsletter_memberships WHERE id=$1 FOR UPDATE',[id]);
          return rowData(r.rows[0]);
        },
        async save(r,revision,sealed){
          const values=[r.id,r.key.email,r.key.list,r.key.scope,r.status,r.consentVersion,r.source,date(r.requestedAt),date(r.confirmedAt),date(r.unsubscribedAt),r.confirmHash,date(r.confirmExpiresAt),r.unsubscribeHash,revision,sealed];
          await q(`INSERT INTO newsletter_memberships(id,email,list,scope,status,consent_version,source,requested_at,confirmed_at,unsubscribed_at,confirm_hash,confirm_expires_at,unsubscribe_hash,revision,unsubscribe_sealed)
            VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
            ON CONFLICT (email,list,scope) DO UPDATE SET status=EXCLUDED.status,consent_version=EXCLUDED.consent_version,source=EXCLUDED.source,requested_at=EXCLUDED.requested_at,confirmed_at=EXCLUDED.confirmed_at,unsubscribed_at=EXCLUDED.unsubscribed_at,confirm_hash=EXCLUDED.confirm_hash,confirm_expires_at=EXCLUDED.confirm_expires_at,unsubscribe_hash=EXCLUDED.unsubscribe_hash,revision=EXCLUDED.revision,unsubscribe_sealed=EXCLUDED.unsubscribe_sealed`,values);
          await q('INSERT INTO newsletter_consent_audit(membership_id,revision,status,consent_version,source) VALUES ($1,$2,$3,$4,$5)',[r.id,revision,r.status,r.consentVersion,r.source]);
        },
        async erase(record){
          await q('DELETE FROM newsletter_memberships WHERE id=$1',[record.id]);
          await q('DELETE FROM newsletter_contacts WHERE email=$1 AND NOT EXISTS (SELECT 1 FROM newsletter_memberships WHERE email=$1)',[record.key.email]);
        },
        async enqueue(j){
          await q('INSERT INTO newsletter_delivery_outbox(membership_id,revision,kind,sealed,list) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',[j.id,j.revision,j.kind,j.sealed,j.list??null]);
        },
        async lockJob(j){
          const r=await q('SELECT sealed,delivered_at,list FROM newsletter_delivery_outbox WHERE membership_id=$1 AND revision=$2 AND kind=$3 FOR UPDATE',[j.id,j.revision,j.kind]);
          return r.rows[0]?{sealed:r.rows[0].sealed,list:r.rows[0].list,delivered:r.rows[0].delivered_at!=null}:null;
        },
        async ack(j){
          await q('UPDATE newsletter_delivery_outbox SET delivered_at=now(),sealed=NULL WHERE membership_id=$1 AND revision=$2 AND kind=$3',[j.id,j.revision,j.kind]);
        }
      };
      try {await q('BEGIN'); const result=await work(tx);await q('COMMIT');return result;}
      catch(e){await q('ROLLBACK');throw e;} finally{c.release();}
    },
    async jobs(limit=20){
      const c=await pool.connect();
      try{const r=await c.query('SELECT membership_id AS id,revision,kind FROM newsletter_delivery_outbox WHERE delivered_at IS NULL ORDER BY created_at LIMIT $1',[Math.max(1,Math.min(100,limit))]);return r.rows;}finally{c.release();}
    }
  }
}
