import test from 'node:test';
import assert from 'node:assert/strict';
import {seatCounts,updateQuota,holdSeat,confirmSeat,cancelHold,type SeatState} from '../src/app/pro/apercu/InstituteSeatQuotas';
const time = 100000;
const base: SeatState = {quotas:{a:3,b:1},bookings:[
 {id:'confirmed',courseId:'a',channel:'al-wasil',status:'confirmed'},
 {id:'direct',courseId:'a',channel:'direct',status:'confirmed'},
 {id:'other',courseId:'b',channel:'al-wasil',status:'confirmed'},
 {id:'expired',courseId:'a',channel:'al-wasil',status:'pending',expiresAt:time},
]};
test('only confirmed Al-Wasil bookings and active holds count, scoped to offer',()=>{
 assert.deepEqual(seatCounts(base,'a',time),{quota:3,confirmed:1,pending:0,remaining:2});
 assert.equal(seatCounts(base,'new',time).remaining,0);
});
test('quota cannot be negative, partial or below booked capacity',()=>{
 for(const quota of [-1,0,2.5,1001])assert.throws(()=>updateQuota(base,'a',quota,time));
 assert.equal(updateQuota(base,'a',5,time).quotas.a,5);
});
test('pending seats prevent overbooking and quota reduction',()=>{
 const first=holdSeat(base,'a','pending1',time);
 assert.deepEqual(seatCounts(first,'a',time),{quota:3,confirmed:1,pending:1,remaining:1});
 assert.equal(holdSeat(first,'a','pending1',time),first);
 assert.throws(()=>updateQuota(first,'a',1,time));
 const full=holdSeat(first,'a','pending2',time);
 assert.throws(()=>holdSeat(full,'a','pending3',time));
 assert.equal(seatCounts(full,'a',time+15*60*1000).remaining,2);
 assert.throws(()=>confirmSeat(full,'pending2',time+15*60*1000));
});
test('confirmation consumes a hold once; pending cancellation releases; direct ignored',()=>{
 const full=holdSeat(holdSeat(base,'a','pending1',time),'a','pending2',time);
 const confirmed=confirmSeat(full,'pending1',time);
 assert.deepEqual(seatCounts(confirmed,'a',time),{quota:3,confirmed:2,pending:1,remaining:0});
 assert.equal(confirmSeat(confirmed,'pending1',time),confirmed);
 assert.equal(seatCounts(cancelHold(confirmed,'pending2'),'a',time).remaining,1);
 assert.throws(()=>confirmSeat(base,'direct',time));
});
