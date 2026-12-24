'use client';
import { useEffect, useRef, useState } from 'react';
import { requestCalendarDownload } from './calendarDownload';
import { eventCalendar } from './calendarExport';
import { upcomingDates, fixtures, registrations, DEMO_REFERENCE, dateStatusLabels, formatDemoDate } from './nextDates';
import styles from './space.module.css';
import EventCard from '@/components/home/EventCard';
import HomeNearbyMap, { type MapPin } from './HomeNearbyMap';

type Item = { id: string; type: string; group: string; title: string; place: string; detail: string };
const sample: Item[] = [
  { id: 'course-a', type: 'instituts', group: 'Instituts', title: 'Initiation au tajwid', place: 'En ligne', detail: 'Cours individuel · exemple' },
  { id: 'course-b', type: 'instituts', group: 'Instituts', title: 'Arabe pour débutants', place: 'En ligne', detail: 'Cours collectif · exemple' },
  { id: 'event-a', type: 'events', group: 'Événements', title: 'Atelier de calligraphie', place: 'Paris', detail: 'Samedi 26 décembre · 14 h · exemple' },
  { id: 'event-b', type: 'events', group: 'Événements', title: 'Rencontre et découverte', place: 'Orly', detail: 'Dimanche 27 décembre · 15 h · exemple' },
  { id: 'event-c', type: 'events', group: 'Événements', title: 'Cercle de lecture', place: 'Paris', detail: 'Dimanche 27 décembre · 11 h · exemple' },
  { id: 'fund-a', type: 'funds', group: 'Cagnottes', title: 'Kits solidaires', place: 'En ligne', detail: 'Collecte fictive · aucun paiement' },
  { id: 'aid-a', type: 'aid', group: 'Maraudes', title: 'Distribution de repas', place: 'Paris', detail: 'Samedi · exemple' },
  { id: 'local-a', type: 'local', group: 'Activités et piscines', title: 'Séance de natation', place: 'Orly', detail: 'Créneau fictif' },
  { id: 'trip-a', type: 'travel', group: 'Voyages humanitaires', title: 'Voyage solidaire', place: 'À confirmer', detail: 'Fiche fictive' },
  { id: 'pilgrimage-a', type: 'pilgrimage', group: 'Hajj et Omra', title: 'Séjour Omra', place: 'À confirmer', detail: 'Fiche fictive' },
];
const upcomingDays = [
  { title: 'Samedi 26 décembre', ids: ['event-a'] },
  { title: 'Dimanche 27 décembre', ids: ['event-c','event-b'] },
];
const eventPoints: Record<string,{lat:number;lng:number}> = {
  'event-a': {lat:48.864,lng:2.370},
  'event-b': {lat:48.743,lng:2.390},
  'event-c': {lat:48.853,lng:2.325},
};
const eventPins: MapPin[] = sample.flatMap(item => {
  const geo=eventPoints[item.id];
  return !geo ? [] : [{ ...geo,id:item.id,itemId:item.id,kind:'events',title:item.title,city:item.place,address:'Repère de démonstration',path:'#agenda-demo',note:'Événement fictif.' }];
});
const parisPins=eventPins.filter(pin=>pin.city==='Paris');
const orlyPins=eventPins.filter(pin=>pin.city==='Orly');
const groups = [
  { label: 'Événements', links: [['events','Découvrir les événements'],['tickets','Mes inscriptions'],['past','Événements passés'],['fav-events','Favoris']] },
  { label: 'Instituts', links: [['instituts','Découvrir les instituts'],['fav-instituts','Favoris']] },
  { label: 'Mon espace élève', links: [['notes','Notes de cours'],['agenda','Agenda et révisions'],['billing','Paiements et abonnements']] },
  { label: 'Solidarité', links: [['aid','Maraudes'],['funds','Cagnottes et zakat'],['donations','Mes dons'],['fav-solidarity','Favoris']] },
  { label: 'Sorties et voyages', links: [['local','Activités et piscines'],['travel','Voyages humanitaires'],['pilgrimage','Hajj et Omra'],['fav-pilgrimage','Favoris Hajj et Omra'],['fav-travel','Favoris']] },
];
const name: Record<string,string> = { home:'Vue d’ensemble', all:'Tous mes favoris', events:'Découvrir les événements', tickets:'Mes inscriptions', past:'Événements passés', instituts:'Découvrir les instituts', notes:'Notes de cours', agenda:'Agenda et révisions', billing:'Paiements et abonnements', aid:'Maraudes', funds:'Cagnottes et zakat', donations:'Mes dons', local:'Activités et piscines', travel:'Voyages humanitaires', pilgrimage:'Hajj et Omra', 'fav-events':'Mes événements favoris', 'fav-instituts':'Mes instituts favoris', 'fav-solidarity':'Mes favoris solidaires', 'fav-travel':'Mes sorties et voyages favoris', 'fav-pilgrimage':'Mes favoris Hajj et Omra' };
const allowed: Record<string,string[]> = { 'fav-events':['events'], 'fav-instituts':['instituts'], 'fav-solidarity':['aid','funds'], 'fav-travel':['local','travel','pilgrimage'], 'fav-pilgrimage':['pilgrimage'] };
const groupsOrder=['Instituts','Événements','Cagnottes','Maraudes','Activités et piscines','Voyages humanitaires','Hajj et Omra'];

export default function SpacePreview() {
  const [view,setView]=useState('home');
  const [selectedDate,setSelectedDate]=useState<string|null>(null);
  const [calendarMessage,setCalendarMessage]=useState('');
  const detailHeading=useRef<HTMLHeadingElement>(null);
  const detailTrigger=useRef<HTMLButtonElement|null>(null);
  useEffect(()=>{ if(selectedDate) detailHeading.current?.focus(); },[selectedDate]);
  const [menu,setMenu]=useState(false);
  const [favs,setFavs]=useState(['course-a','event-a','event-b','event-c','fund-a','aid-a','pilgrimage-a']);
  const [city,setCity]=useState('Toutes les villes');
  const [mapIds,setMapIds]=useState(eventPins.map(pin=>pin.itemId));
  const [note,setNote]=useState('');
  const [date,setDate]=useState('');
  const [done,setDone]=useState(false);
  function open(next: string) { setView(next); setMenu(false); setSelectedDate(null); setCalendarMessage(''); }
  function toggle(id: string) { setFavs(previous=>previous.includes(id)?previous.filter(item=>item!==id):[...previous,id]); }
  function card(item: Item) { const saved=favs.includes(item.id); return <article className={styles.card} key={item.id}>
    <p className={styles.tag}>{item.group}</p><h3>{item.title}</h3><p>{item.place}</p><p>{item.detail}</p>
    <button className={styles.heart} type="button" aria-label={(saved?'Retirer des favoris : ':'Ajouter aux favoris : ')+item.title} aria-pressed={saved} onClick={()=>toggle(item.id)}>{saved?'♥':'♡'}</button>
  </article>; }
  function eventCard(item: Item) {
    const saved = favs.includes(item.id);
    return <div key={item.id} style={{ position:'relative', minWidth:0 }}>
      <EventCard title={item.title} date={item.detail} location={item.place} organizer="Organisateur fictif"
        tag={item.type === 'events' ? 'Événement fictif' : item.group + ' · exemple'}
        category={item.type === 'pilgrimage' ? 'famille' : item.type === 'aid' || item.type === 'funds' ? 'maraude' : item.id === 'event-c' ? 'cours' : 'conference'} href={undefined} />
      <button className={styles.heart} type="button" aria-label={(saved?'Retirer des favoris : ':'Ajouter aux favoris : ')+item.title}
        aria-pressed={saved} onClick={()=>toggle(item.id)}>{saved?'♥':'♡'}</button>
    </div>;
  }
  function solidarityCard(item: Item) {
    const saved = favs.includes(item.id);
    const pilgrimage = item.type === 'pilgrimage';
    return <article className={styles.mediaCard} key={item.id}>
      <div className={styles.mediaImage}>
        <img src={pilgrimage ? '/images/brand/mosque-v2.png' : '/images/testimonials/solidarite.png'} alt="" loading="lazy" />
        <span className={styles.mediaTag}>{item.group}</span>
        <button className={styles.heart} type="button" aria-label={(saved?'Retirer des favoris : ':'Ajouter aux favoris : ')+item.title}
          aria-pressed={saved} onClick={()=>toggle(item.id)}>{saved?'♥':'♡'}</button>
        <span className={styles.mediaPlace}>{item.place}</span>
      </div>
      <div className={styles.mediaBody}><h3>{item.title}</h3><p>{item.detail}</p></div>
    </article>;
  }
  const nextDates=upcomingDates(fixtures,favs,registrations,DEMO_REFERENCE);
  const dateDetail=nextDates.find(item=>item.id===selectedDate);
  function downloadCalendar() {
    if (!dateDetail) return;
    const requested=requestCalendarDownload(dateDetail,new Date().toISOString().replace(/\.\d{3}Z$/,'Z'),{
      createUrl: blob=>URL.createObjectURL(blob),
      revokeUrl: url=>URL.revokeObjectURL(url),
      request: (url,filename)=>{
        const link=document.createElement('a');
        link.href=url; link.download=filename;
        document.body.appendChild(link);
        try { link.click(); } finally { link.remove(); }
      },
      later: callback=>{window.setTimeout(callback,1000);},
    });
    setCalendarMessage(requested?'Téléchargement du fichier de démonstration demandé. Ouvre-le dans ton calendrier si tu le souhaites.':'Le fichier agenda n’a pas pu être préparé. Réessaie.');
  }
  const favoriteView=view==='all'||Boolean(allowed[view]);
  const saved=sample.filter(item=>favs.includes(item.id)&&(view==='all'||allowed[view]?.includes(item.type)));
  const catalog=sample.filter(item=>item.type===view&&(view!=='events'||city==='Toutes les villes'||item.place===city));

  return <main className={styles.shell}>
    <aside id="space-menu" className={styles.sidebar} data-open={menu}>
      <div className={styles.brand}>AL-WASIL<span>Mon espace</span></div>
      <nav aria-label="Menu de Mon espace">
        <button type="button" aria-current={view==='home'?'page':undefined} onClick={()=>open('home')}>Vue d’ensemble</button>
        {groups.map((group,index)=><details key={group.label} open={index===0||group.links.some(([key])=>key===view)||undefined}>
          <summary>{group.label}</summary>
          {group.links.map(([key,label])=><button type="button" key={key} aria-current={key===view?'page':undefined} onClick={()=>open(key)}>{label}</button>)}
        </details>)}
      </nav>
    </aside>
    <div className={styles.workspace}>
      <header className={styles.bar}>
        <button className={styles.mobile} type="button" aria-expanded={menu} aria-controls="space-menu" onClick={()=>setMenu(!menu)}>Menu</button>
        <span>Mon espace Al-Wasil</span>
        <button className={styles.counter} type="button" aria-label={'Voir tous mes favoris, '+favs.length+' enregistrés'} onClick={()=>open('all')}>♥ <span>{favs.length}</span></button>
      </header>
      <div className={styles.banner}><p>MON ESPACE AL-WASIL</p><h1>{name[view]}</h1></div>
      <p className={styles.notice}>Aperçu avec des exemples fictifs. Aucun compte, paiement ou sauvegarde.</p>
      <section className={styles.content} aria-label={name[view]}>
        {view==='home'&&<div className={styles.overview}>
          <section aria-labelledby="next-dates-heading">
            <h2 id="next-dates-heading"><mark>Mes prochaines dates</mark></h2>
            <p>Exemples fictifs au 22 décembre 2026. Aucune réservation réelle.</p>
            {nextDates.length===0?<p>Tu n’as aucune date à venir.</p>:<div style={{display:'grid',gap:'.6rem'}}>
              {nextDates.map(item=><article key={item.id} className={styles.card}>
                <p className={styles.tag}>{dateStatusLabels[item.state]}</p>
                <h3>{item.title}</h3>
                <p><time dateTime={item.startsAt}>{formatDemoDate(item.startsAt)}</time> · {item.place}</p>
                <button type="button" aria-expanded={selectedDate===item.id} aria-controls={selectedDate===item.id?'next-date-detail':undefined} onClick={event=>{detailTrigger.current=event.currentTarget;setCalendarMessage('');setSelectedDate(prev=>prev===item.id?null:item.id);}}>Voir les détails de {item.title}</button>
              </article>)}
            </div>}
            {dateDetail&&<article id="next-date-detail" className={styles.card} aria-labelledby="next-date-title">
              <h3 id="next-date-title" ref={detailHeading} tabIndex={-1}>{dateDetail.title}</h3><p>{dateStatusLabels[dateDetail.state]}</p>
              <p>{formatDemoDate(dateDetail.startsAt)} à {formatDemoDate(dateDetail.endsAt)} · {dateDetail.place}</p>
              {eventCalendar(dateDetail,DEMO_REFERENCE)&&<button type="button" onClick={downloadCalendar}>Télécharger dans mon agenda (.ics, démo)</button>}
              {calendarMessage&&<p role="status">{calendarMessage}</p>}
              <button type="button" onClick={()=>{setSelectedDate(null);setCalendarMessage('');detailTrigger.current?.focus();}}>Fermer le détail</button>
            </article>}
          </section>
          {[
            { id:'events', title:'Agenda des événements musulmans', kicker:'NOTRE AGENDA', lead:'Les événements à venir.', description:'Retrouve les rencontres et ateliers que tu as enregistrés.', types:['events'], label:'Voir tous mes événements favoris', target:'fav-events' },
            { id:'solidarity', title:'Solidarité', kicker:'MES FAVORIS SOLIDAIRES', lead:'Agir et s’entraider.', description:'Retrouve les maraudes et cagnottes que tu as mises de côté.', types:['aid','funds'], label:'Voir tous mes favoris solidaires', target:'fav-solidarity' },
            { id:'pilgrimage', title:'Hajj et Omra', kicker:'MES FAVORIS HAJJ ET OMRA', lead:'Préparer mon voyage.', description:'Retrouve les offres Hajj et Omra que tu as enregistrées.', types:['pilgrimage'], label:'Voir tous mes favoris Hajj et Omra', target:'fav-pilgrimage' },
          ].map(block=>{
            const cards=sample.filter(item=>block.types.includes(item.type)&&favs.includes(item.id));
            return <section key={block.id} aria-labelledby={'overview-'+block.id}>
              <h2 id={'overview-'+block.id}><mark>{block.title}</mark></h2>
              <div className={styles.eventShowcase}>
                <aside className={styles.eventIntro}><p>{block.kicker}</p><h3>{block.lead}</h3><p>{block.description}</p></aside>
                {cards.length>0?<div className={styles.eventRail} id={'rail-'+block.id} tabIndex={0} role="group" aria-label={block.title+' : favoris'}>{cards.map(eventCard)}</div>
                  :<p style={{alignSelf:'center',padding:'1rem'}}>Aucun favori dans cette rubrique pour le moment.</p>}
              </div>
              <div className={styles.sectionHeading} style={{justifyContent:'flex-end',marginTop:'.6rem',marginBottom:0}}>
                <button type="button" onClick={()=>open(block.target)}>{block.label} <span aria-hidden="true">↗</span></button>
              </div>
            </section>;
          })}
        </div>}
        {view==='events'&&<>
          <HomeNearbyMap eventsPreview pins={city==='Paris'?parisPins:city==='Orly'?orlyPins:eventPins} onVisibleItemIds={setMapIds} />
          <label className={styles.filter}>Ville de démonstration <select value={city} onChange={event=>setCity(event.target.value)}><option>Toutes les villes</option><option>Paris</option><option>Orly</option></select></label>
          <section id="agenda-demo" aria-labelledby="agenda-demo-title">
            <h2 id="agenda-demo-title">Agenda des prochains événements</h2>
            <p>Les mêmes repères, classés par jour. Toutes les dates ci-dessous sont fictives.</p>
            {catalog.filter(item=>mapIds.includes(item.id)).length===0&&<p>Aucun événement dans cette sélection. Élargis le rayon ou retire ta position.</p>}
            {upcomingDays.map(day=>{
              const items=day.ids.flatMap(id=>catalog.filter(item=>item.id===id&&mapIds.includes(id)));
              return items.length===0?null:<section key={day.title} aria-label={day.title} style={{marginBlock:'1rem 1.65rem'}}>
                <h3 style={{marginBottom:'.65rem'}}>{day.title}</h3>
                <div className={styles.grid}>{items.map(eventCard)}</div>
              </section>;
            })}
          </section>
        </>}
        {view!=='events'&&catalog.length>0&&<div className={styles.grid}>{catalog.map(['funds','aid','pilgrimage'].includes(view)?solidarityCard:card)}</div>}
        {favoriteView&&(saved.length===0?<p>Tu n’as encore rien enregistré dans cette rubrique.</p>:['fav-events','fav-solidarity','fav-pilgrimage'].includes(view)?<div className={styles.grid}>{saved.map(eventCard)}</div>:groupsOrder.map(group=>{
          const items=saved.filter(item=>item.group===group);
          return items.length===0?null:<details open key={group} className={styles.collection}>
            <summary>{group} <span>{items.length}</span></summary>
            {items.length>2?<details className={styles.more}><summary>Voir plus</summary><div className={styles.row} aria-label={group} tabIndex={0}>{items.slice(2).map(card)}</div></details>:null}
            <div className={styles.row} aria-label={group} tabIndex={0}>{items.slice(0,2).map(card)}</div>
          </details>;
        }))}
        {view==='notes'&&<div className={styles.form}><label htmlFor="note-preview">Ton carnet de démonstration</label><textarea id="note-preview" rows={6} maxLength={1500} value={note} onChange={e=>setNote(e.target.value)} placeholder="Exemple : revoir la règle de récitation" /></div>}
        {view==='agenda'&&<div className={styles.form}><label htmlFor="agenda-preview">Prochaine séance (simulation)</label><input id="agenda-preview" type="datetime-local" value={date} onChange={e=>setDate(e.target.value)} /><label className={styles.check}><input type="checkbox" checked={done} onChange={e=>setDone(e.target.checked)} /> Exercice de démonstration terminé</label></div>}
        {view==='tickets'&&<><h2>À venir</h2><p>Une inscription confirmée apparaîtra ici, qu’elle soit gratuite ou payante. Les favoris restent à part.</p></>}
        {view==='past'&&<p>Les événements passés auxquels tu as participé apparaîtront ici.</p>}
        {view==='billing'&&<p>Les reçus et abonnements pris sur Al-Wasil apparaîtront ici après activation des paiements.</p>}
        {view==='donations'&&<p>Aucun don vérifié. Les cagnottes peuvent être enregistrées en favoris, sans être comptées comme des dons.</p>}
      </section>
    </div>
  </main>;
}

