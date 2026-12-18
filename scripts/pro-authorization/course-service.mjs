import { permitsOrganizationAction } from './policy.mjs';

const publicCourse = r => ({ id:r.id, title:r.title, state:r.state });
const validId = x => typeof x === 'string' && /^[a-zA-Z0-9_-]{1,96}$/.test(x);
export function createCourseService({ repository, readPrincipal }) {
  // Repository and readPrincipal must be server-owned; no roles accepted from a request.
  return {
    async listCourses({ organizationId }) {
      if (!validId(organizationId)) return [];
      const principal = await readPrincipal();
      if (principal?.authenticated !== true || !validId(principal.userId)) return [];
      return repository.read(async tx => {
        const organization = await tx.organization(organizationId);
        if (organization?.id !== organizationId) return [];
        const memberships = await tx.memberships(organizationId, principal.userId);
        if (!memberships.some(m=>m?.organizationId===organizationId && m?.userId===principal.userId && m?.state==='active')) return [];
        const courses = await tx.courses(organizationId);
        const teachingAssignments = await tx.assignments(organizationId, principal.userId);
        return courses.filter(resource => permitsOrganizationAction({ principal, organization, memberships, teachingAssignments, resource, action:'read-course' })).map(publicCourse);
      });
    },
    async setAttendance({ organizationId, courseId, enrollmentId, state }) {
      if (![organizationId,courseId,enrollmentId].every(validId) || !['present','absent'].includes(state)) return false;
      const principal = await readPrincipal();
      if (principal?.authenticated !== true || !validId(principal.userId)) return false;
      return repository.transaction(async tx => {
        const organization = await tx.organization(organizationId);
        if (organization?.id !== organizationId) return false;
        const memberships = await tx.memberships(organizationId, principal.userId);
        if (!memberships.some(m=>m?.organizationId===organizationId && m?.userId===principal.userId && m?.state==='active')) return false;
        const resource = await tx.course(organizationId, courseId);
        if (resource?.id !== courseId) return false;
        const teachingAssignments = await tx.assignments(organizationId, principal.userId);
        if (!permitsOrganizationAction({ principal, organization, memberships, teachingAssignments, resource, action:'mark-attendance' })) return false;
        const enrollment = await tx.enrollment(organizationId, courseId, enrollmentId);
        if (enrollment?.organizationId !== organizationId || enrollment.courseId !== courseId || enrollment.id !== enrollmentId || enrollment.state !== 'active') return false;
        return (await tx.writeAttendance({ organizationId, courseId, enrollmentId, state, recordedBy:principal.userId })) === true;
      });
    }
  };
}
