import test from 'node:test';
import { strictEqual as equal } from 'node:assert';
import { permitsOrganizationAction } from './policy.mjs';

const userId = 'user-fixture';
const org = (id = 'a', kind = 'mosque', state = 'active') => ({ id, kind, state });
const member = (organizationId, role, state = 'active', uid = userId) => ({ organizationId, role, state, userId: uid });
const course = (organizationId = 'a', id = 'class-x', state = 'active') => ({ organizationId, id, kind: 'course', state });
const event = organizationId => ({ organizationId, id: 'event-x', kind: 'event' });
const unit = organizationId => ({ organizationId, id: organizationId, kind: 'organization' });
const assignment = (organizationId = 'a', courseId = 'class-x', state = 'active', uid = userId) =>
  ({ organizationId, courseId, state, userId: uid });
const input = (overrides = {}) => ({
  principal: { authenticated: true, userId }, organization: org(), memberships: [member('a','owner')],
  action: 'read-course', resource: course(), teachingAssignments: [], ...overrides
});
const check = (name, expected, data) => test(name, () => equal(permitsOrganizationAction(input(data)), expected));
check('owner reads their own organization course', true);
check('membership in a second organization does not transfer its role', false, {
  memberships: [member('a','event-organizer'), member('b','owner')]
});
check('resources remain bound to their own organization even with memberships in both', false, {
  memberships: [member('a','owner'), member('b','owner')], resource: course('b')
});
check('trusted organization b can be selected independently across memberships', true, {
  organization: org('b','institute'), memberships: [member('a','event-organizer'), member('b','manager')], resource: course('b')
});
check('missing authenticated identity does not authorize an action', false, {principal: {authenticated:false, userId}});
check('revoked membership does not authorize an action', false, {memberships: [member('a','owner','revoked')]});
check('conflicting duplicate memberships do not authorize either role', false, {
  memberships: [member('a','owner'), member('a','teacher','revoked')]
});
check('inactive organization is unavailable for new access', false, {organization: org('a','mosque','paused')});
check('an unrelated role is not a fallback for an unknown action', false, {action:'unrecognized'});
check('an assigned teacher can mark active course attendance', true, {
  memberships:[member('a','teacher')], action:'mark-attendance', teachingAssignments:[assignment()]
});
check('a teacher cannot read another course without an active assignment', false, {
  memberships:[member('a','teacher')], teachingAssignments:[assignment('a','class-else')]
});
check('a same-named course in a different organization is not an assignment', false, {
  memberships:[member('a','teacher')], teachingAssignments:[assignment('b')]
});
check('teacher assignment is checked against the current identity and state', false, {
  memberships:[member('a','teacher')], teachingAssignments:[assignment('a','class-x','active','other-user'),assignment('a','class-x','revoked')]
});
check('an archived course can be read but not modified', false, {
  action:'mark-attendance',resource:course('a','class-x','archived')
});
check('authorized owner can read a retained archived course', true, {
  resource:course('a','class-x','archived')
});
check('mosque organizer can edit a mosque event', true, {
  action:'edit-event',resource:event('a'),memberships:[member('a','event-organizer')]
});
check('independent organizer edits events only in their organizer space', true, {
  organization:org('a','independent-organizer'),action:'edit-event',resource:event('a'),memberships:[member('a','event-organizer')]
});
check('event organizer has no staff-management access', false, {
  action:'manage-members',resource:unit('a'),memberships:[member('a','event-organizer')]
});
check('institute owner cannot edit mosque prayer display', false, {
  organization:org('a','institute'),action:'edit-prayer-screen',resource:unit('a')
});
check('mosque manager can edit the local prayer display', true, {
  action:'edit-prayer-screen',resource:unit('a'),memberships:[member('a','manager')]
});
check('private tutor can access their own course without holding a mosque role', true, {
  organization:org('a','private-tutor')
});
check('an action cannot use a different resource kind', false, {action:'edit-event',resource:course()});
check('an unexpected organization category has no default access', false, {organization:org('a','unrecognized')});
check('malformed structured action is not accepted as a named permission', false, {action:['edit-prayer-screen'],resource:unit('a')});
