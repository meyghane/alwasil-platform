// SEC-01 prototype. Inputs are authoritative server rows, never request JSON.
// Only verified active memberships grant access. No global bypass.
const rules = Object.freeze({
  mosque: Object.freeze({
    'manage-members': ['owner'],
    'edit-prayer-screen': ['owner', 'manager'],
    'edit-event': ['owner', 'manager', 'event-organizer'],
    'read-course': ['owner', 'manager', 'teacher'],
    'mark-attendance': ['owner', 'manager', 'teacher']
  }),
  institute: Object.freeze({
    'manage-members': ['owner'],
    'read-course': ['owner', 'manager', 'teacher'],
    'mark-attendance': ['owner', 'manager', 'teacher']
  }),
  'private-tutor': Object.freeze({
    'read-course': ['owner', 'teacher'],
    'mark-attendance': ['owner', 'teacher']
  }),
  'independent-organizer': Object.freeze({
    'edit-event': ['owner', 'event-organizer']
  })
});

const courseActions = new Set(['read-course', 'mark-attendance']);
const expectedKind = action => courseActions.has(action) ? 'course'
  : action === 'edit-event' ? 'event' : 'organization';

export function permitsOrganizationAction({ principal, organization, memberships, action, resource, teachingAssignments } = {}) {
  if (
    principal?.authenticated !== true ||
    typeof principal.userId !== 'string' || !principal.userId ||
    organization?.state !== 'active' ||
    typeof organization.id !== 'string' || !organization.id ||
    typeof organization.kind !== 'string' ||
    typeof action !== 'string' ||
    !Object.hasOwn(rules, organization.kind) ||
    !Array.isArray(memberships)
  ) return false;
  const policy = rules[organization.kind];
  if (!Object.hasOwn(policy, action)) return false;
  if (resource?.organizationId !== organization.id ||
      resource.kind !== expectedKind(action) ||
      typeof resource.id !== 'string' || !resource.id ||
      (resource.kind === 'organization' && resource.id !== organization.id)) return false;

  const matches = memberships.filter(m =>
    m?.organizationId === organization.id && m.userId === principal.userId
  );
  if (matches.length !== 1) return false;
  const [membership] = matches;
  if (membership.state !== 'active' || !policy[action].includes(membership.role)) return false;
  if (action === 'mark-attendance' && resource.state !== 'active') return false;
  if (membership.role !== 'teacher') return true;

  return Array.isArray(teachingAssignments) && teachingAssignments.some(assignment =>
    assignment?.state === 'active' &&
    assignment.organizationId === organization.id &&
    assignment.courseId === resource.id &&
    assignment.userId === principal.userId
  );
}
