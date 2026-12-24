import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {prayerKeys,localTime} from '../src/lib/aladhan-client';
const require=createRequire(process.env.ADHAN_TEST_DIR+'/package.json');
const {Coordinates,PrayerTimes,CalculationMethod,HighLatitudeRule,Madhab}=require('adhan');
const fixtures=JSON.parse(readFileSync(new URL('./fixtures/aladhan-observed-2026-12-24.json',import.meta.url),'utf8'));
const mins=(v:string)=>{const [h,m]=v.split(':').map(Number);return h*60+m;};
for(const item of fixtures.filter((x:any)=>!Array.isArray(x.data))){
 const row=item.data, meta=row.meta, date=row.date.gregorian.date.split('-').reverse().join('-'),method=meta.method.id;
 const p=method===3?CalculationMethod.MuslimWorldLeague():CalculationMethod.Other();
 if(method!==3){p.fajrAngle=meta.method.params.Fajr;p.ishaAngle=meta.method.params.Isha;}
 p.madhab=Madhab.Shafi;p.highLatitudeRule=HighLatitudeRule.TwilightAngle;
 const [y,m,d]=date.split('-').map(Number);
 const times=new PrayerTimes(new Coordinates(meta.latitude,meta.longitude),new Date(y,m-1,d),p);
 const local={Fajr:times.fajr,Sunrise:times.sunrise,Dhuhr:times.dhuhr,Asr:times.asr,Maghrib:times.maghrib,Isha:times.isha};
 const ordered=prayerKeys.every((k,i)=>i===0||Date.parse(row.timings[k])>Date.parse(row.timings[prayerKeys[i-1]]));
 console.log('PRAYER_COMPARISON',JSON.stringify({name:item.name,source:item.source,date,method,angles:meta.method.params,school:meta.school,highLatitude:meta.latitudeAdjustmentMethod,calendar:row.date.hijri.method,remoteChronologyValid:ordered,rows:prayerKeys.map(key=>{const a=localTime(row.timings[key],meta.timezone),b=localTime(local[key].toISOString(),meta.timezone);const diff=((mins(b)-mins(a)+2160)%1440)-720;return {prayer:key,aladhan:a,adhan:b,wallClockDifferenceMinutes:diff,absoluteDifferenceMinutes:ordered?(local[key].getTime()-Date.parse(row.timings[key]))/60000:null};})}));
}
for(const item of fixtures.filter((x:any)=>Array.isArray(x.data))){
 const rows=item.data;
 console.log('ALADHAN_CALENDAR_OBSERVED',JSON.stringify({name:item.name,source:item.source,count:rows.length,first:rows[0].date.gregorian.date,last:rows.at(-1).date.gregorian.date,firstFajr:localTime(rows[0].timings.Fajr,rows[0].meta.timezone),firstMaghrib:localTime(rows[0].timings.Maghrib,rows[0].meta.timezone),calendar:rows[0].date.hijri.method}));
}
