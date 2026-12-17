import test from "node:test";
import assert from "node:assert/strict";
import { previewAlumniAudience, type Contact, type Enrollment } from "../src/lib/alwasil-pro/alumni-audience.ts";
const alice: Contact = { organizationId: "a", contactId: "alice", adultVerified: true, status: "alumni", optionalChannels: { email: true, in_app: true } };
const contact = (contactId: string, patch: Partial<Contact> = {}): Contact => ({...alice, contactId, ...patch});
const enrolled = (contactId: string, cohortId = "2027", organizationId = "a"): Enrollment => ({contactId, cohortId, organizationId});
const run = (contacts: Contact[], enrollments: Enrollment[]) => previewAlumniAudience({
  organizationId: "a", cohortIds: ["2027","2028","2027"], channels: ["email","in_app","email"], contacts, enrollments
});
test("overlapping archived cohorts produce once per contact and channel", () => {
  assert.deepEqual(run([alice], [enrolled("alice"), enrolled("alice","2028"), enrolled("alice")]),
    [{contactId:"alice",channel:"email"},{contactId:"alice",channel:"in_app"}]);
});
test("includes learners who left without progressing when eligible", () => {
  assert.deepEqual(run([contact("left",{status:"withdrawn",optionalChannels:{email:true}})], [enrolled("left")]),
    [{contactId:"left",channel:"email"}]);
});
test("never uses contacts or enrollments from another organization", () => {
  assert.deepEqual(run([alice, contact("bob",{organizationId:"b"})], [enrolled("alice","2027","b"),enrolled("bob")]),[]);
});
test("excludes minors and unknown age, current students, and untargeted cohorts", () => {
  assert.deepEqual(run([contact("minor",{adultVerified:false}), contact("active",{status:"current"}), alice],
    [enrolled("minor"), enrolled("active"),enrolled("alice","2026")]),[]);
});
test("refuses ambiguous duplicates and honors channel-specific opt-out", () => {
  assert.deepEqual(run([alice,contact("alice",{optionalChannels:{email:false}}),contact("bob",{optionalChannels:{in_app:true}})],
    [enrolled("alice"),enrolled("bob")]),[{contactId:"bob",channel:"in_app"}]);
});
test("missing scope is rejected", () => {
  assert.throws(() => previewAlumniAudience({organizationId:"",cohortIds:[],channels:[],contacts:[],enrollments:[]}), /scope/);
});
