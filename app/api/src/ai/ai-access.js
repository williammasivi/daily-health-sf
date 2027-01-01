const WRITABLE_ROLES = new Set(["OWNER", "ADMIN", "DOCTOR", "STAFF"]);
const INVITABLE_ROLES = new Set(["ADMIN", "DOCTOR", "STAFF", "VIEWER"]);

export function canReadConversation(conversation, userId, membership = null) {
  if (!conversation || conversation.ownerId !== userId) return false;
  if (!conversation.facilityId) return true;
  return Boolean(
    membership &&
    membership.userId === userId &&
    membership.facilityId === conversation.facilityId
  );
}

export function canWriteInFacility(role) {
  return WRITABLE_ROLES.has(role);
}

export function canManageFacilityMembers(actorRole, targetRole) {
  if (!["OWNER", "ADMIN"].includes(actorRole)) return false;
  if (!INVITABLE_ROLES.has(targetRole)) return false;
  if (targetRole === "ADMIN" && actorRole !== "OWNER") return false;
  return true;
}
