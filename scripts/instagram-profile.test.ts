import test from 'node:test';
import assert from 'node:assert/strict';
import { instagramProfile } from '../src/lib/instagram-profile';
test('uses the case-preserving handle of a profile URL and discards tracking', () => {
 assert.deepEqual(instagramProfile('https://instagram.com/asso.Exemple_2/?igsh=abc'), { handle: 'asso.Exemple_2', href: 'https://www.instagram.com/asso.Exemple_2/' });
});
test('omits links without a true Instagram profile path', () => {
 for (const link of ['https://instagram.com/p/post/', 'https://instagram.com/reel/', 'https://instagram.com/stories/nom/900/', 'https://instagram.com.example.org/test/', 'https://user@instagram.com/test/', 'http://instagram.com/test/', 'not-an-url']) assert.equal(instagramProfile(link), null, link);
});
