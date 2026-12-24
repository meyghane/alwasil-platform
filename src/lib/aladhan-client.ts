// AlAdhan public timing adapter. No user location, no audio, no Neon.
export type PublicPlace={latitude:number;longitude:number;timezone:string;label:string;kind:'public-city'|'verified-mosque';verificationSource?:string};
export type PrayerConfig={method:number;school:0|1;highLatitude:1|2|3;calendarMethod:'UAQ'|'HJCoSA'|'DIYANET'|'MATHEMATICAL';tune:readonly number[]};
export const prayerKeys=['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'] as const;
export type PrayerKey=typeof prayerKeys[number];
export type PrayerDay={date:string;hijriDate:string;hijriMethod:PrayerConfig['calendarMethod'];timezone:string;latitude:number;longitude:number;source:'AlAdhan - horaires calculés';method:number;methodParams:{Fajr:number;Isha:number}|null;school:number;highLatitude:number;times:Record<PrayerKey,string>};
export const parisPlace:PublicPlace={latitude:48.8566,longitude:2.3522,timezone:'Europe/Paris',label:'Paris',kind:'public-city'};
export const franceConfig:PrayerConfig={method:12,school:0,highLatitude:3,calendarMethod:'UAQ',tune:[0,0,0,0,0,0,0,0,0]};
const datePattern=/^\d{4}-\d{2}-\d{2}$/;
const isoInstant=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
function validDate(day:string){return datePattern.test(day)&&!Number.isNaN(Date.parse(day+'T12:00:00Z'))&&new Date(day+'T12:00:00Z').toISOString().slice(0,10)===day;}
export function civilDay(now:Date,timezone:string){return new Intl.DateTimeFormat('sv-SE',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now);}
export function dayAfter(day:string){if(!validDate(day))throw Error('invalid date');return new Date(Date.parse(day+'T12:00:00Z')+86400000).toISOString().slice(0,10);}
export function localTime(instant:string,timezone:string){return new Intl.DateTimeFormat('en-GB',{timeZone:timezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(instant));}
function validate(place:PublicPlace,config:PrayerConfig){
 if(!Number.isFinite(place.latitude)||Math.abs(place.latitude)>90||!Number.isFinite(place.longitude)||Math.abs(place.longitude)>180)throw Error('invalid coordinates');
 new Intl.DateTimeFormat('en-GB',{timeZone:place.timezone}).format();
 if(place.kind!=='public-city'&&place.kind!=='verified-mosque')throw Error('public location required');
 if(place.kind==='verified-mosque'){const u=new URL(place.verificationSource??'');if(u.protocol!=='https:'||u.username||u.password)throw Error('verified public source required');}
 if(!Number.isInteger(config.method)||config.method<0||config.method>23||![0,1].includes(config.school)||![1,2,3].includes(config.highLatitude)||!['UAQ','HJCoSA','DIYANET','MATHEMATICAL'].includes(config.calendarMethod)||config.tune.length!==9||config.tune.some(x=>!Number.isInteger(x)||Math.abs(x)>60))throw Error('invalid calculation config');
}
export function prayerUrl(path:string,place:PublicPlace,config:PrayerConfig){
 validate(place,config);
 if(!/^(?:timings\/\d{2}-\d{2}-\d{4}|(?:calendar|hijriCalendar)\/\d{4}\/\d{1,2})$/.test(path))throw Error('invalid endpoint');
 const url=new URL('https://api.aladhan.com/v1/'+path);
 for(const [key,value] of Object.entries({latitude:place.latitude,longitude:place.longitude,method:config.method,school:config.school,latitudeAdjustmentMethod:config.highLatitude,timezonestring:place.timezone,calendarMethod:config.calendarMethod,tune:config.tune.join(','),iso8601:'true'}))url.searchParams.set(key,String(value));
 return url;
}
type ApiRow={date?:{gregorian?:{date?:string};hijri?:{date?:string;method?:string;month?:{number?:number};year?:string;day?:string}};meta?:{timezone?:string;latitude?:number;longitude?:number;method?:{id?:number;params?:{Fajr?:number;Isha?:number}};school?:string;latitudeAdjustmentMethod?:string};timings?:Record<string,unknown>};
function normalize(row:ApiRow,place:PublicPlace,config:PrayerConfig):PrayerDay{
 const date=row.date?.gregorian?.date?.split('-').reverse().join('-')??'';
 const hijri=row.date?.hijri?.date??'',meta=row.meta;
 if(!validDate(date)||!/^\d{2}-\d{2}-\d{4}$/.test(hijri)||meta?.timezone!==place.timezone||meta?.method?.id!==config.method||meta.school!==(config.school===0?'STANDARD':'HANAFI')||meta.latitudeAdjustmentMethod!==({1:'MIDDLE_OF_THE_NIGHT',2:'ONE_SEVENTH',3:'ANGLE_BASED'} as const)[config.highLatitude]||
    typeof meta.latitude!=='number'||Math.abs(meta.latitude-place.latitude)>0.001||typeof meta.longitude!=='number'||Math.abs(meta.longitude-place.longitude)>0.001)throw Error('unexpected timing metadata');
 // Calendar methods are separate; an API reporting a different method must not
 // label a prediction as the requested calendar.
 if(row.date?.hijri?.method!==config.calendarMethod)throw Error('unexpected calendar method');
 const times=Object.fromEntries(prayerKeys.map(key=>{const value=row.timings?.[key];if(typeof value!=='string'||!isoInstant.test(value)||!Number.isFinite(Date.parse(value)))throw Error('missing prayer time');return [key,value];})) as PrayerDay['times'];
 const order=prayerKeys.map(key=>Date.parse(times[key]));if(order.some((value,i)=>i>0&&value<=order[i-1]))throw Error('invalid prayer ordering');
 return {date,hijriDate:hijri,hijriMethod:config.calendarMethod,timezone:place.timezone,latitude:place.latitude,longitude:place.longitude,source:'AlAdhan - horaires calculés',method:config.method,methodParams:typeof meta.method?.params?.Fajr==='number'&&typeof meta.method?.params?.Isha==='number'?{Fajr:meta.method.params.Fajr,Isha:meta.method.params.Isha}:null,school:config.school,highLatitude:config.highLatitude,times};
}
type Fetcher=(url:URL,options:{signal:AbortSignal;next?:{revalidate:number}})=>Promise<Response>;
export function createPrayerClient(fetcher:Fetcher=fetch,now=Date.now){
 // Cache local to this instance. Next fetch revalidation also caches by FULL URL.
 const local=new Map<string,{expires:number,promise:Promise<unknown>}>();
 async function request<T>(url:URL,parse:(data:unknown)=>T):Promise<T>{
  const key=url.href;const hit=local.get(key);if(hit&&hit.expires>now())return hit.promise as Promise<T>;
  if(local.size>=96)local.delete(local.keys().next().value!);
  const task=(async()=>{
   const response=await fetcher(url,{signal:AbortSignal.timeout(7000),next:{revalidate:86400}});
   if(!response.ok)throw Error('AlAdhan unavailable');
   const body=await response.json() as {code?:number;data?:unknown};if(body.code!==200)throw Error('AlAdhan unavailable');
   return parse(body.data);
  })();
  local.set(key,{expires:now()+86400000,promise:task});
  try{return await task;}catch(error){if(local.get(key)?.promise===task)local.delete(key);throw error;}
 }
 return {
  async daily(place:PublicPlace,config:PrayerConfig,day:string){
   if(!validDate(day))throw Error('invalid date');
   return request(prayerUrl('timings/'+day.split('-').reverse().join('-'),place,config),data=>{
    const row=normalize(data as ApiRow,place,config);if(row.date!==day)throw Error('unexpected date');return row;
   });
  },
  async monthly(place:PublicPlace,config:PrayerConfig,year:number,month:number,hijri=false){
   if(!Number.isInteger(year)||year<1000||year>3000||!Number.isInteger(month)||month<1||month>12)throw Error('invalid calendar');
   return request(prayerUrl((hijri?'hijriCalendar':'calendar')+'/'+year+'/'+month,place,config),data=>{
    if(!Array.isArray(data))throw Error('invalid calendar');
    const days=data.map(raw=>normalize(raw as ApiRow,place,config));
    const expected=hijri?null:new Date(Date.UTC(year,month,0)).getUTCDate();
    if(hijri?![29,30].includes(days.length):days.length!==expected)throw Error('incomplete calendar');
    for(let i=0;i<days.length;i++){
     if(i>0&&dayAfter(days[i-1].date)!==days[i].date)throw Error('noncontiguous calendar');
     const expectedPrefix=String(year)+'-'+String(month).padStart(2,'0');
     if(hijri?days[i].hijriDate!==String(i+1).padStart(2,'0')+'-'+String(month).padStart(2,'0')+'-'+year:!days[i].date.startsWith(expectedPrefix)||days[i].date.slice(-2)!==String(i+1).padStart(2,'0'))throw Error('wrong calendar month');
    }
    return days;
   });
  },
  ramadan(place:PublicPlace,config:PrayerConfig,hijriYear:number){return this.monthly(place,config,hijriYear,9,true);}
 };
}
export const aladhan=createPrayerClient();
// Mosque TV adapter: calculated adhan can be copied to draft for review;
// iqama, Friday prayers and mosque-specific decisions are never overwritten.
export function reviewedMosqueDraft(place:PublicPlace,day:PrayerDay,existing:readonly {name:string;adhan:string;iqama:string}[]){
 validate(place,{...franceConfig,method:day.method,school:day.school as 0|1,highLatitude:day.highLatitude as 1|2|3,calendarMethod:day.hijriMethod});
 if(place.kind!=='verified-mosque'||day.timezone!==place.timezone||day.latitude!==place.latitude||day.longitude!==place.longitude)throw Error('verified mosque configuration required');
 const mapping:Record<string,PrayerKey>={Fajr:'Fajr',Dhohr:'Dhuhr',Asr:'Asr',Maghrib:'Maghrib',Icha:'Isha'};
 return existing.map(row=>({...row,adhan:mapping[row.name]?localTime(day.times[mapping[row.name]],place.timezone):row.adhan}));
}
export function nextPrayer(now:Date,today:PrayerDay,tomorrow?:PrayerDay){
 if(civilDay(now,today.timezone)!==today.date)return null;
 const names=['Fajr','Dhuhr','Asr','Maghrib','Isha'] as const;
 for(const name of names){const target=Date.parse(today.times[name]);if(target>now.getTime())return {name,minutes:Math.ceil((target-now.getTime())/60000)};}
 if(tomorrow&&tomorrow.date===dayAfter(today.date)&&tomorrow.timezone===today.timezone&&tomorrow.method===today.method&&tomorrow.school===today.school&&tomorrow.highLatitude===today.highLatitude&&tomorrow.latitude===today.latitude&&tomorrow.longitude===today.longitude){const target=Date.parse(tomorrow.times.Fajr);if(target>now.getTime())return {name:'Fajr' as const,minutes:Math.ceil((target-now.getTime())/60000)};}
 return null;
}
