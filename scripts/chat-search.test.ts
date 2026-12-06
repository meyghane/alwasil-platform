import test from 'node:test';
import assert from 'node:assert/strict';
import { searchPublicRecords, answerChat, type ChatRecord } from '../src/lib/chat-search';
const now = new Date('2026-09-22T12:00:00Z');
const record = (category: string, extra: Partial<ChatRecord> = {}): ChatRecord => ({ id: 'test-record', category, status: 'approved', title: 'Fixture de test', city: 'Paris', dateStart: new Date('2026-10-01'), isSpam: false, metadata: {}, ...extra });
for (const [question, category, route, metadata] of [
  ['événements à Paris', 'event', '/events', {}],
  ['mosquées à Paris', 'institute', '/lieux-priere', { subType: 'mosquee' }],
  ['instituts à Paris', 'institute', '/education', { subType: 'institut' }],
  ['solidarité à Paris', 'solidarity', '/solidarity', {}],
  ['Omra à Paris', 'hajj', '/hajj/offres/test-record', { publicOfferVerified: true }],
] as const) test(`chatbot : ${category} vers la vraie rubrique`, () => {
  const reply = searchPublicRecords(question, [record(category, { metadata })], now);
  assert.match(reply, /Fixture de test/); assert.ok(reply.includes(route));
});
test('chatbot : fiches pending, spam et événements passés exclus', () => {
  const reply = searchPublicRecords('événements', [record('event', { status: 'pending' }), record('event', { isSpam: true }), record('event', { dateStart: new Date('2020-01-01') })], now);
  assert.match(reply, /pas trouvé/); assert.doesNotMatch(reply, /Fixture/);
});
test('chatbot : aucune donnée interne ni contact inventé', () => {
  const reply = searchPublicRecords('instituts', [record('institute', { metadata: { source: 'SECRET_SOURCE', raw: { contact: 'PRIVATE_CONTACT' } } })], now);
  assert.doesNotMatch(reply, /SECRET_SOURCE|PRIVATE_CONTACT|approved/);
});
test('chatbot : Hajj sans agence vérifiée bloqué', () => assert.match(searchPublicRecords('hajj', [record('hajj')], now), /pas trouvé/));
test('chatbot : mosquée distincte des instituts', () => assert.match(searchPublicRecords('instituts', [record('institute', { metadata: { subType: 'mosquee' } })], now), /pas trouvé/));
test('chatbot : erreur API claire et aucun détail technique', async () => {
  const response = await answerChat(new Request('http://localhost/api/chat', { method: 'POST', body: JSON.stringify({ messages: [{ role: 'user', content: 'événements' }] }) }), async () => { throw new Error('secret database'); });
  assert.equal(response.status, 503); assert.doesNotMatch(await response.text(), /secret database/);
});
test('chatbot : JSON invalide traité', async () => {
  const response = await answerChat(new Request('http://localhost/api/chat', { method: 'POST', body: '{' }), async () => []);
  assert.equal(response.status, 400);
});
test('chatbot : aucun résultat produit un texte non vide', async () => {
  const response = await answerChat(new Request('http://localhost/api/chat', { method: 'POST', body: JSON.stringify({ messages: [{ role: 'user', content: 'événements' }] }) }), async () => []);
  assert.match((await response.json()).text, /pas trouvé/);
});
test('chatbot : recherche bloquée interrompue avec fallback explicite', async () => {
  const response = await answerChat(new Request('http://localhost/api/chat', { method: 'POST', body: JSON.stringify({ messages: [{ role: 'user', content: 'mosquées' }] }) }), () => new Promise(() => {}), 5);
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /momentanément indisponible/);
});

test('chatbot : les fiches emploi conservées hors du catalogue public', () => {
  const reply = searchPublicRecords('emploi à Paris', [record('job')], now);
  assert.doesNotMatch(reply, /Fixture de test|\/jobs/);
});


const localFuture = (category: string, city: string, title: string) => record(category, {
  city, title, dateStart: new Date('2099-12-10T12:00:00Z'),
});
const choisyLibrary = localFuture('library', 'Choisy-le-Roi', 'Librairie Choisy');
const lyonEvent = localFuture('event', 'Lyon', 'Conférence Lyon');
const choisyEvent = localFuture('event', 'Choisy-le-Roi', 'Conférence Choisy');

test('chatbot : garde Choisy après « tout », puis « événements », sans résultat lyonnais', async () => {
  const request = new Request('http://localhost/api/chat', { method: 'POST', body: JSON.stringify({ messages: [
    { role: 'user', content: 'Il y a quoi près de Choisy-le-Roi ?' },
    { role: 'assistant', content: 'Précise une catégorie ou regarde Lyon.' },
    { role: 'user', content: 'tout' },
    { role: 'assistant', content: 'Tu veux chercher à Lyon ?' },
    { role: 'user', content: 'événements' },
  ] }) });
  const reply = (await (await answerChat(request, async () => [choisyLibrary, lyonEvent])).json()).text;
  assert.match(reply, /pas trouvé.*Choisy-le-Roi/);
  assert.doesNotMatch(reply, /Lyon|Librairie/);
});

test('chatbot : « tout » présente plusieurs catégories de la même commune', () => {
  const reply = searchPublicRecords('tout', [lyonEvent, choisyLibrary, choisyEvent], now, ['près de Choisy le Roi']);
  assert.match(reply, /Événements :/);
  assert.match(reply, /Librairies :/);
  assert.match(reply, /Conférence Choisy/);
  assert.doesNotMatch(reply, /Lyon|Précise/);
});

test('chatbot : une nouvelle ville explicite remplace la précédente et garde la catégorie', () => {
  const reply = searchPublicRecords('Et à Lyon ?', [choisyEvent, lyonEvent], now, ['événements à Choisy-le-Roi']);
  assert.match(reply, /Conférence Lyon/);
  assert.doesNotMatch(reply, /Conférence Choisy/);
});

test('chatbot : pas de recherche nationale implicite pour une ville absente', () => {
  const reply = searchPublicRecords('événements', [lyonEvent], now, ['près de Petite-Commune-Inconnue', 'tout']);
  assert.match(reply, /pas trouvé.*Petite Commune Inconnue/);
  assert.doesNotMatch(reply, /Lyon/);
});

test('chatbot : l’élargissement national doit être explicite', () => {
  const reply = searchPublicRecords('partout en France', [choisyEvent, lyonEvent], now, ['événements à Choisy-le-Roi']);
  assert.match(reply, /Conférence Lyon/);
  assert.match(reply, /Conférence Choisy/);
});

test('chatbot : les fiches masquées ne remontent pas dans un aperçu local', () => {
  const hidden = { ...choisyEvent, metadata: { editorialExclusion: { excluded: true } } };
  const reply = searchPublicRecords('tout à Choisy-le-Roi', [hidden, choisyLibrary], now);
  assert.match(reply, /Librairie Choisy/);
  assert.doesNotMatch(reply, /Conférence Choisy/);
});

test('chatbot : les deux messages du 94 gardent le Val-de-Marne et affichent Orly', async () => {
  const local = record('institute', { department: '94', city: 'Orly', title: 'Institut des Sciences du Coran d’Orly', publicPath: '/fiches/abc/coran-orly' });
  const unrelated = record('institute', { department: '69', city: 'Lyon', title: 'Institut lyonnais' });
  const paris = record('institute', { department: '75', city: 'Paris', title: 'Institut parisien' });
  for (const questions of [
    ["y'a quoi comme cours dans le 94"],
    ["y'a quoi comme cours dans le 94", "y'a pas de cours d'institut rien ?"],
    ['cours dans le Val-de-Marne'],
    ['cours département 94'],
  ]) {
    const req = new Request('http://localhost/api/chat', { method: 'POST', body: JSON.stringify({ messages: questions.map(content => ({role: 'user', content})) }) });
    const text = (await (await answerChat(req, async () => [unrelated, paris, local])).json()).text;
    assert.match(text, /Val-de-Marne \(94\)/);
    assert.match(text, /fiches\/abc\/coran-orly/);
    assert.doesNotMatch(text, /lyonnais|parisien|pas trouvé/);
  }
  assert.match(searchPublicRecords('cours en Île-de-France', [paris, local, unrelated], now), /Institut parisien/);
  assert.doesNotMatch(searchPublicRecords('cours en Île-de-France', [paris, local, unrelated], now), /lyonnais/);
  assert.doesNotMatch(searchPublicRecords('cours dans le 92', [paris, local], now), /Orly|parisien/);
});

test('chatbot : une question locale sans catégorie donne des résultats dès le premier tour', async () => {
  const request = new Request('http://localhost/api/chat', { method: 'POST', body: JSON.stringify({ messages: [
    { role: 'user', content: "Il y a quoi près de Choisy-le-Roi ?" },
  ] }) });
  const reply = (await (await answerChat(request, async () => [
    lyonEvent, choisyLibrary, { ...choisyEvent, publicPath: '/fiches/abc/conference-choisy' },
  ])).json()).text;
  assert.match(reply, /Librairie Choisy/);
  assert.match(reply, /\[Conférence Choisy\]\(\/fiches\/abc\/conference-choisy\)/);
  assert.doesNotMatch(reply, /Lyon|Précise|Tu veux/);
});

test('chatbot : une recherche locale sans fiche ne retourne pas de résultats nationaux', () => {
  const reply = searchPublicRecords('près de Choisy-le-Roi', [lyonEvent], now);
  assert.match(reply, /pas trouvé.*Choisy Le Roi/);
  assert.doesNotMatch(reply, /Lyon|Tu veux/);
});

test('chatbot : indique la matière de la fiche publique sans réutiliser les champs libres', () => {
  const local = record('institute', { department: '94', city: 'Orly', title: 'ISCO', publicPath: '/fiches/abc/coran-orly', metadata: {raw: { courses: ['coran', 'tajwid', 'prix 123 tel contact@abc.fr'] }} });
  const reply = searchPublicRecords('cours dans le 94', [local], now);
  assert.match(reply, /Orly\) : Coran, tajwid/);
  assert.doesNotMatch(reply, /prix|contact/);
  assert.doesNotMatch(searchPublicRecords('cours dans le 94', [{ ...local, publicPath: undefined }], now), /tajwid/);
});
