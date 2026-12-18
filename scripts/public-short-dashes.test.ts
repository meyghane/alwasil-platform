import test from 'node:test';
import assert from 'node:assert/strict';
import { shortPublicDashes, withoutEmDashes } from '../src/lib/typography';

test('normalise tous les séparateurs longs visibles, dont le résultat Sanabelle', () => {
  for (const cp of [0x2012, 0x2013, 0x2014, 0x2015]) {
    const dash = String.fromCodePoint(cp);
    assert.equal(shortPublicDashes('École Sanabelle ' + dash + ' Marseille'), 'École Sanabelle - Marseille');
  }
  assert.equal(shortPublicDashes('après-midi'), 'après-midi');
  assert.equal(shortPublicDashes('après' + String.fromCodePoint(0x2011) + 'midi'), 'après-midi');
});
test('les chemins et les URL sont inchangés', () => {
  const specialPath = '/fiches/abc' + String.fromCodePoint(0x2013) + 'def';
  const source = 'https://example.org' + specialPath;
  const item = { title: 'A' + String.fromCodePoint(0x2014) + 'B', path: specialPath, href: source, links: [source] };
  assert.deepEqual(withoutEmDashes(item), { ...item, title: 'A - B' });
});
