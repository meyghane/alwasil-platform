import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPrayerClient,prayerUrl,parisPlace,franceConfig,civilDay,dayAfter,nextPrayer,reviewedMosqueDraft,localTime} from '../src/lib/aladhan-client';
const keys=['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'];
function raw(day:string,hijri='01-09-1448',timezone='Europe/Paris',lat=48.8566,lon=2.3522){
 return {date:{gregorian:{date:day.split('-').reverse().join('-')},hijri:{date:hijri,method:'UAQ'}},meta:{timezone,latitude:lat,longitude:lon,school:'STANDARD',latitudeAdjustmentMethod:'ANGLE_BASED',method:{id:12,params:{Fajr:12,Isha:12}}},timings:Object.fromEntries(keys.map((k,i)=>[k,day+'T'+String(6+i*2).padStart(2,'0')+':00:00+01:00']))};
}
const json=(data:unknown)=>Response.json({code:200,data});
test('explicit method, timezone, school, angles, calendar and tuning, no user location',()=>{
 const url=prayerUrl('timings/15-01-2027',parisPlace,franceConfig);
 assert.equal(url.origin,'https://api.aladhan.com');assert.equal(url.searchParams.get('method'),'12');
 assert.equal(url.searchParams.get('school'),'0');assert.equal(url.searchParams.get('latitudeAdjustmentMethod'),'3');
 assert.equal(url.searchParams.get('calendarMethod'),'UAQ');assert.equal(url.searchParams.get('timezonestring'),'Europe/Paris');
 assert.equal(url.searchParams.get('tune'),'0,0,0,0,0,0,0,0,0');
 assert.throws(()=>prayerUrl('x',parisPlace,franceConfig));
 assert.throws(()=>prayerUrl('timings/15-01-2027',{...parisPlace,kind:'verified-mosque'},franceConfig));
});
test('cache coalesces identical day requests; change day or settings changes key; no stale yesterday',async()=>{
 let calls=0;
 const client=createPrayerClient(async url=>{calls++;return json(raw(url.pathname.split('/').at(-1)!.split('-').reverse().join('-')))});
 await Promise.all([client.daily(parisPlace,franceConfig,'2027-01-15'),client.daily(parisPlace,franceConfig,'2027-01-15')]);assert.equal(calls,1);
 await client.daily(parisPlace,franceConfig,'2027-01-16');assert.equal(calls,2);
 await client.daily(parisPlace,{...franceConfig,tune:[1,0,0,0,0,0,0,0,0]},'2027-01-16');assert.equal(calls,3);
});
test('mismatched date/timezone/calendar rejected, retry after outage, unavailable not a fabrication',async()=>{
 let calls=0;
 const client=createPrayerClient(async()=>{calls++;return calls===1?new Response('',{status:503}):json(raw('2027-01-15'));});
 await assert.rejects(client.daily(parisPlace,franceConfig,'2027-01-15'),/unavailable/);
 assert.equal((await client.daily(parisPlace,franceConfig,'2027-01-15')).date,'2027-01-15');
 for(const bad of [{...raw('2027-01-14')},{...raw('2027-01-15','01-09-1448','UTC')},{...raw('2027-01-15'),date:{gregorian:{date:'15-01-2027'},hijri:{date:'01-09-1448',method:'HJCoSA'}}}]){
  await assert.rejects(createPrayerClient(async()=>json(bad)).daily(parisPlace,franceConfig,'2027-01-15'));
 }
});
test('Gregorian monthly and Hijri Ramadan calendars validate complete contiguous dates',async()=>{
 const feb=Array.from({length:28},(_,i)=>raw('2027-02-'+String(i+1).padStart(2,'0')));
 const c=createPrayerClient(async()=>json(feb));assert.equal((await c.monthly(parisPlace,franceConfig,2027,2)).length,28);
 let day='2027-02-08';const ramadan=Array.from({length:30},(_,i)=>{const r=raw(day,String(i+1).padStart(2,'0')+'-09-1448');day=dayAfter(day);return r;});
 const rc=createPrayerClient(async url=>{assert.equal(url.pathname,'/v1/hijriCalendar/1448/9');return json(ramadan);});assert.equal((await rc.ramadan(parisPlace,franceConfig,1448)).length,30);
 await assert.rejects(createPrayerClient(async()=>json(ramadan.slice(0,27))).ramadan(parisPlace,franceConfig,1448),/incomplete/);
});
test('Paris date midnight, summer time, true next Fajr after Isha, source and mosque preservation',async()=>{
 assert.equal(civilDay(new Date('2027-01-15T23:00:00Z'),'Europe/Paris'),'2027-01-16');
 assert.equal(civilDay(new Date('2027-07-15T22:00:00Z'),'Europe/Paris'),'2027-07-16');
 assert.equal(localTime('2027-07-15T11:00:00Z','Europe/Paris'),'13:00');
 const c=createPrayerClient(async url=>json(raw(url.pathname.split('/').at(-1)!.split('-').reverse().join('-'))));
 const today=await c.daily(parisPlace,franceConfig,'2027-01-15'),tomorrow=await c.daily(parisPlace,franceConfig,'2027-01-16');
 assert.equal(nextPrayer(new Date('2027-01-15T20:00:00+01:00'),today,tomorrow)?.minutes,600);
 assert.equal(nextPrayer(new Date('2027-01-15T20:00:00+01:00'),today),null);
 assert.equal(nextPrayer(new Date('2027-01-16T00:00:00+01:00'),today,tomorrow),null);
 assert.throws(()=>reviewedMosqueDraft(parisPlace,today,[]));
 const mosque={...parisPlace,kind:'verified-mosque' as const,verificationSource:'https://example.invalid/public'};
 const existing=[{name:'Fajr',adhan:'05:59',iqama:'06:15'},{name:'Jumua',adhan:'13:00',iqama:'13:30'}];
 const updated=reviewedMosqueDraft(mosque,today,existing);assert.equal(updated[0].adhan,'06:00');assert.equal(updated[0].iqama,'06:15');assert.deepEqual(updated[1],existing[1]);
 assert.throws(()=>reviewedMosqueDraft({...mosque,latitude:47},today,existing));
});

test('observed official AlAdhan responses validate Paris and calendars, Oslo timestamp anomaly fails closed',async()=>{
 const fixtures=JSON.parse(readFileSync(new URL('./fixtures/aladhan-observed-2026-12-24.json',import.meta.url),'utf8'));
 const lookup=(name:string)=>createPrayerClient(async()=>json(fixtures.find((f:{name:string})=>f.name===name).data));
 const winter=await lookup('paris-winter').daily(parisPlace,franceConfig,'2027-01-15');
 assert.equal(localTime(winter.times.Fajr,winter.timezone),'07:24');assert.equal(localTime(winter.times.Maghrib,winter.timezone),'17:21');
 const summer=await lookup('paris-summer').daily(parisPlace,franceConfig,'2027-07-15');
 assert.equal(localTime(summer.times.Isha,summer.timezone),'23:25');
 assert.equal((await lookup('february').monthly(parisPlace,franceConfig,2027,2)).length,28);
 const ramadan=await lookup('ramadan').ramadan(parisPlace,franceConfig,1448);
 assert.equal(ramadan.length,29);assert.equal(ramadan[0].date,'2027-02-08');assert.equal(ramadan.at(-1)?.date,'2027-03-08');
 await assert.rejects(lookup('oslo-summer').daily({latitude:59.9139,longitude:10.7522,timezone:'Europe/Oslo',label:'Oslo fixture',kind:'public-city'},{...franceConfig,method:3},'2027-07-15'),/invalid prayer ordering/);
});
