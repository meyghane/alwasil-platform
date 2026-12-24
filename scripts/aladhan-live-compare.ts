import {createPrayerClient,parisPlace,franceConfig,prayerKeys,localTime,type PublicPlace} from '../src/lib/aladhan-client';
import {Coordinates,PrayerTimes,CalculationMethod,HighLatitudeRule,Madhab} from 'adhan';
const oslo:PublicPlace={latitude:59.9139,longitude:10.7522,timezone:'Europe/Oslo',label:'Oslo fixture',kind:'public-city'};
const trials=[
 {place:parisPlace,date:'2027-01-15',method:12},
 {place:parisPlace,date:'2027-07-15',method:12},
 {place:oslo,date:'2027-07-15',method:3},
];
let responses=0;
const client=createPrayerClient(async(url,options)=>{
 const response=await fetch(url,{signal:options.signal});
 const raw=await response.clone().json().catch(()=>null);
 console.log('ALADHAN_RESPONSE',JSON.stringify({path:url.pathname,status:response.status,method:raw?.data?.meta?.method?.id,timezone:raw?.data?.meta?.timezone,calendarMethod:raw?.data?.date?.hijri?.method,rows:Array.isArray(raw?.data)?raw.data.length:undefined}));
 return response;
});
for(const {place,date,method} of trials){
 try{
  const c={...franceConfig,method};const remote=await client.daily(place,c,date);
  const p=method===3?CalculationMethod.MuslimWorldLeague():CalculationMethod.Other();
  if(method!==3){if(!remote.methodParams)throw Error('method angles not documented in response');p.fajrAngle=remote.methodParams.Fajr;p.ishaAngle=remote.methodParams.Isha;}
  p.madhab=Madhab.Shafi;p.highLatitudeRule=HighLatitudeRule.TwilightAngle;
  const [y,m,d]=date.split('-').map(Number);
  const times=new PrayerTimes(new Coordinates(place.latitude,place.longitude),new Date(y,m-1,d),p);
  const local={Fajr:times.fajr,Sunrise:times.sunrise,Dhuhr:times.dhuhr,Asr:times.asr,Maghrib:times.maghrib,Isha:times.isha};
  console.log('PRAYER_COMPARISON',JSON.stringify({place:place.label,date,method,angles:remote.methodParams,school:c.school,highLatitude:c.highLatitude,calendar:c.calendarMethod,rows:prayerKeys.map(key=>({prayer:key,aladhan:localTime(remote.times[key],place.timezone),adhan:localTime(local[key].toISOString(),place.timezone),differenceMinutes:(local[key].getTime()-Date.parse(remote.times[key]))/60000}))}));
  responses++;
 }catch(error){console.log('PRAYER_COMPARISON_UNAVAILABLE',JSON.stringify({place:place.label,date,method,error:String(error)}));}
}
try{
 const r=await client.monthly(parisPlace,franceConfig,2027,2);
 console.log('ALADHAN_GREGORIAN_MONTH',JSON.stringify({count:r.length,first:r[0].date,last:r.at(-1)?.date}));
}catch(error){console.log('ALADHAN_GREGORIAN_MONTH_UNAVAILABLE',String(error));}
try{
 const r=await client.ramadan(parisPlace,franceConfig,1448);
 console.log('ALADHAN_RAMADAN_ESTIMATE',JSON.stringify({count:r.length,first:r[0].date,last:r.at(-1)?.date,firstFajr:localTime(r[0].times.Fajr,r[0].timezone),firstMaghrib:localTime(r[0].times.Maghrib,r[0].timezone),calendar:r[0].hijriMethod,warning:'calculated calendar, local announcement controls'}));
}catch(error){console.log('ALADHAN_RAMADAN_UNAVAILABLE',String(error));}
console.log('ALADHAN_COMPARISON_OBSERVED',responses+'/'+trials.length);
