import test from 'node:test';
import { deepStrictEqual as eq } from 'node:assert';
import {createCourseService} from './course-service.mjs';
const rows = [
{organizationId:'a',id:'shared',title:'A',kind:'course',state:'active', internalNotes:'private-fixture'},
{organizationId:'a',id:'archived',title:'Archive',kind:'course',state:'archived'},
{organizationId:'b',id:'shared',title:'B',kind:'course',state:'active'}];
const make = ({role='teacher', authenticated=true, revoke=false, badList=false, badEnrollment=false, paused=false}={}) => {
  const calls=[],writes=[];
  const tx={
    organization:id=>({id,kind:'institute',state:paused?'paused':'active'}),
    memberships:(id,userId) => [{organizationId:id,userId,role:id==='a'?role:'viewer',state:revoke?'revoked':'active'}],
    courses:id => {calls.push(['list',id]);return badList?rows:rows.filter(r=>r.organizationId===id)},
    course:(id,key)=>{calls.push(['course',id,key]);return rows.find(r=>r.organizationId===id&&r.id===key)},
    assignments:(id,userId)=>[{organizationId:'a',userId,courseId:'shared',state:'active'}],
    enrollment:(org,course,id)=>{calls.push(['enrollment',org,course,id]);return {organizationId:badEnrollment?'b':org,courseId:course,id,state:'active'}},
    writeAttendance:x=>{writes.push(x);return true;}
  };
  const repository={read:f=>f(tx),transaction:async f=>{calls.push(['transaction']);return await f(tx);}};
  return {s:createCourseService({repository,readPrincipal:async()=>({authenticated,userId:'fake-user'})}),calls,writes};
};
const input={organizationId:'a',courseId:'shared',enrollmentId:'enrolled',state:'present'};
test('course list shows only assigned classes and public fields', async()=>{
  const {s}=make({badList:true}); eq(await s.listCourses(input),[{id:'shared',title:'A',state:'active'}]);
});
test('second organization role does not inherit rights',async()=>{
  const {s}=make();eq(await s.listCourses({organizationId:'b'}),[]);eq(await s.setAttendance({...input,organizationId:'b'}),false);
});
test('successful write receives all scope keys within transaction',async()=>{
  const {s,calls,writes}=make();eq(await s.setAttendance(input),true);eq(calls,[['transaction'],['course','a','shared'],['enrollment','a','shared','enrolled']]);eq(writes,[{...input,recordedBy:'fake-user'}]);
});
test('revocation returns no list or write and skips sensitive lookups',async()=>{
  const {s,writes,calls}=make({revoke:true});eq(await s.listCourses(input),[]);eq(await s.setAttendance(input),false);eq(writes,[]);eq(calls,[['transaction']]);
});
test('archived class stays readable for owner but not writable',async()=>{
  const {s,writes}=make({role:'owner'});eq((await s.listCourses(input)).length,2);eq(await s.setAttendance({...input,courseId:'archived'}),false);eq(writes,[]);
});
test('nonmatching enrollment scope is declined',async()=>{
  const {s,writes}=make({badEnrollment:true});eq(await s.setAttendance(input),false);eq(writes,[]);
});
test('no signed-in identity yields no repository calls',async()=>{
  const {s,calls}=make({authenticated:false});eq(await s.listCourses(input),[]);eq(await s.setAttendance(input),false);eq(calls,[]);
});
test('paused establishment rejects changes',async()=>{
  const {s,writes}=make({paused:true});eq(await s.setAttendance(input),false);eq(writes,[]);
});
test('unsupported attendance state never starts transaction',async()=>{
  const {s,calls}=make();eq(await s.setAttendance({...input,state:'other'}),false);eq(calls,[]);
});
