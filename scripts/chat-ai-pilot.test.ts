import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enhancePrivateChat, pilotPayload } from '../src/lib/chat-ai-pilot.ts';
import { retrievePublicChat } from '../src/lib/chat-search.ts';

const question = 'Cours de Coran pour ma fille samedi ? Personne Privée, privée@example.net';
const rows = [{ id: 'private-id', category: 'institute', status: 'approved', title: 'Cours de Coran', city: 'Choisy-le-Roi', dateStart: null, isSpam: false,
  metadata: { audience: 'enfants', raw: { courses: ['coran'], contact: 'private@example.net', admin: 'internal', timeStart: '10:00' } } }];
const matches = retrievePublicChat('cours de Coran à Choisy-le-Roi', rows).matches;

test('le fournisseur ne reçoit que des intentions fixes et des faits autorisés', () => {
  const serialized = JSON.stringify(pilotPayload(matches, [question]).data);
  assert.match(serialized, /samedi|enfants/);
  assert.doesNotMatch(serialized, /Personne|example\.net|internal|private-id/);
});
test('plafond atteint : aucun appel fournisseur', async () => {
  let calls = 0;
  const result = await enhancePrivateChat(matches, [question], { apiKey: 'fixture', reserve: async () => false,
    fetcher: async () => { calls++; return new Response(); } });
  assert.equal(result, null);
  assert.equal(calls, 0);
});
test('réservation avant appel, sans outil web et sans conservation applicative', async () => {
  let reserved = false;
  const result = await enhancePrivateChat(matches, [question], { apiKey: 'fixture',
    reserve: async () => { reserved = true; return true; },
    fetcher: async (_, init) => {
      assert.ok(reserved);
      const body = JSON.parse(String(init?.body));
      assert.equal(body.store, false);
      assert.equal(body.tools, undefined);
      assert.equal(body.service_tier, 'default');
      assert.doesNotMatch(String(init?.body), /example\.net/);
      return Response.json({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ answer: 'Un cours est répertorié, mais le samedi reste à confirmer.', refs: [1] }) }] }] });
    } });
  assert.match(result ?? '', /Sources Al-Wasil/);
  assert.match(result ?? '', /\/education/);
});
test('renvoie la recherche classique quand le modèle invente une référence', async () => {
  const result = await enhancePrivateChat(matches, [question], { apiKey: 'fixture', reserve: async () => true,
    fetcher: async () => Response.json({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify({answer:'Réponse fictive', refs:[2]}) }] }] }) });
  assert.equal(result, null);
});

test('un suivi ordinaire sur les cours du 94 est reconnu sans envoyer la phrase ou un nom', async () => {
  const turns = ["y'a quoi comme cours dans le 94 ?", "y'a pas de cours d'institut rien ? Camille"];
  let called = false;
  const result = await enhancePrivateChat(matches, turns, {
    apiKey: 'fixture', reserve: async () => true,
    fetcher: async (_, init) => {
      called = true;
      const body = JSON.parse(String(init?.body));
      const data = JSON.parse(body.input[1].content);
      assert.deepEqual(data.intent, ['cours et instituts']);
      assert.doesNotMatch(body.input[1].content, /Camille|y'a|94/);
      return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({answer:'Un cours de Coran figure dans le catalogue.',refs:[1]})}]}]});
    }
  });
  assert.equal(called, true);
  assert.match(result ?? '', /Un cours de Coran/);
});

test('un résultat IA cite la fiche détaillée validée au lieu de renvoyer vers la rubrique', async () => {
  const localMatches = retrievePublicChat('cours dans le 94', [{...rows[0], department: '94', publicPath: '/fiches/abc/coran'}]).matches;
  const result = await enhancePrivateChat(localMatches, ['cours dans le 94'], {apiKey: 'fixture', reserve: async () => true,
    fetcher: async () => Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({answer:'Un cours de Coran figure dans le catalogue.',refs:[1]})}]}]})});
  assert.match(result ?? '', /\/fiches\/abc\/coran/);
});
