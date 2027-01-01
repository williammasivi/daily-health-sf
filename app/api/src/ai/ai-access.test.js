import test from "node:test";
import assert from "node:assert/strict";
import { canManageFacilityMembers, canReadConversation, canWriteInFacility } from "./ai-access.js";

const userA = "synthetic-user-a";
const userB = "synthetic-user-b";
const facilityA = "synthetic-facility-a";
const facilityB = "synthetic-facility-b";

test("un utilisateur ne lit pas la conversation privée d'un autre compte", () => {
  const conversation = { ownerId: userA, facilityId: null };
  assert.equal(canReadConversation(conversation, userB), false);
  assert.equal(canReadConversation(conversation, userA), true);
});

test("l'accès établissement exige une appartenance au même établissement", () => {
  const conversation = { ownerId: userA, facilityId: facilityA };
  assert.equal(canReadConversation(conversation, userA, null), false);
  assert.equal(canReadConversation(conversation, userA, { userId: userA, facilityId: facilityB }), false);
  assert.equal(canReadConversation(conversation, userA, { userId: userB, facilityId: facilityA }), false);
  assert.equal(canReadConversation(conversation, userA, { userId: userA, facilityId: facilityA }), true);
});

test("VIEWER ne peut pas envoyer de message", () => {
  assert.equal(canWriteInFacility("VIEWER"), false);
  assert.equal(canWriteInFacility("DOCTOR"), true);
  assert.equal(canWriteInFacility("STAFF"), true);
});

test("seuls OWNER et ADMIN peuvent ajouter des membres, sans escalade ADMIN", () => {
  assert.equal(canManageFacilityMembers("OWNER", "ADMIN"), true);
  assert.equal(canManageFacilityMembers("ADMIN", "ADMIN"), false);
  assert.equal(canManageFacilityMembers("DOCTOR", "STAFF"), false);
  assert.equal(canManageFacilityMembers("OWNER", "OWNER"), false);
  assert.equal(canManageFacilityMembers("ADMIN", "DOCTOR"), true);
});
