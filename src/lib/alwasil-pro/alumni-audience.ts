/** Preview only. Caller must obtain tenant scope from authenticated server context.
 * No contact addresses, persistence, dispatch or consent collection here. */
export type Channel = "email" | "in_app";
export type Contact = {
  organizationId: string;
  contactId: string;
  adultVerified: boolean;
  status: "current" | "alumni" | "withdrawn";
  optionalChannels: Partial<Record<Channel, boolean>>;
};
export type Enrollment = {
  organizationId: string;
  contactId: string;
  cohortId: string;
};
export function previewAlumniAudience(input: {
  organizationId: string;
  cohortIds: readonly string[];
  channels: readonly Channel[];
  contacts: readonly Contact[];
  enrollments: readonly Enrollment[];
}): { contactId: string; channel: Channel }[] {
  const { organizationId } = input;
  if (!organizationId.trim()) throw new Error("Missing organization scope");
  const cohorts = new Set(input.cohortIds);
  const roster = new Set(input.enrollments
    .filter(e => e.organizationId === organizationId && cohorts.has(e.cohortId))
    .map(e => e.contactId));
  const channels = [...new Set(input.channels)].filter(c => c === "email" || c === "in_app");
  const contacts = new Map<string, Contact | null>();
  for (const contact of input.contacts) {
    if (contact.organizationId !== organizationId || !roster.has(contact.contactId) || !contact.contactId.trim()) continue;
    // Conflicting records must never resurrect a withdrawn permission.
    contacts.set(contact.contactId, contacts.has(contact.contactId) ? null : contact);
  }
  return [...contacts.entries()].sort(([a],[b]) => a.localeCompare(b))
    .flatMap(([contactId, c]) => {
      if (!c || !c.adultVerified || c.status === "current") return [];
      if (c.status !== "alumni" && c.status !== "withdrawn") return [];
      return channels.filter(channel => c.optionalChannels[channel] === true)
        .map(channel => ({ contactId, channel }));
    });
}
