CREATE TYPE "FacilityMemberRole" AS ENUM ('OWNER', 'ADMIN', 'DOCTOR', 'STAFF', 'VIEWER');
CREATE TYPE "AiMessageRole" AS ENUM ('USER', 'ASSISTANT');

CREATE TABLE "facility_memberships" (
  "membership_id" TEXT NOT NULL,
  "facility_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "role" "FacilityMemberRole" NOT NULL DEFAULT 'STAFF',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "facility_memberships_pkey" PRIMARY KEY ("membership_id")
);
CREATE UNIQUE INDEX "facility_memberships_facility_id_user_id_key"
  ON "facility_memberships"("facility_id", "user_id");
CREATE INDEX "facility_memberships_user_id_idx" ON "facility_memberships"("user_id");
ALTER TABLE "facility_memberships" ADD CONSTRAINT "facility_memberships_facility_id_fkey"
  FOREIGN KEY ("facility_id") REFERENCES "health_facilities"("facility_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "facility_memberships" ADD CONSTRAINT "facility_memberships_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Existing facility creators become owners; no user gains access to another creator's facility.
INSERT INTO "facility_memberships" ("membership_id", "facility_id", "user_id", "role")
SELECT gen_random_uuid()::text, "facility_id", "created_by", 'OWNER'::"FacilityMemberRole"
FROM "health_facilities"
ON CONFLICT ("facility_id", "user_id") DO NOTHING;

CREATE TABLE "ai_conversations" (
  "conversation_id" TEXT NOT NULL,
  "owner_id" TEXT NOT NULL,
  "facility_id" TEXT,
  "title" VARCHAR(120) NOT NULL DEFAULT 'Nouvelle conversation',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ai_conversations_pkey" PRIMARY KEY ("conversation_id")
);
CREATE INDEX "ai_conversations_owner_id_facility_id_updated_at_idx"
  ON "ai_conversations"("owner_id", "facility_id", "updated_at");
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_owner_id_fkey"
  FOREIGN KEY ("owner_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_conversations" ADD CONSTRAINT "ai_conversations_facility_id_fkey"
  FOREIGN KEY ("facility_id") REFERENCES "health_facilities"("facility_id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ai_messages" (
  "message_id" TEXT NOT NULL,
  "conversation_id" TEXT NOT NULL,
  "role" "AiMessageRole" NOT NULL,
  "ciphertext" TEXT NOT NULL,
  "iv" VARCHAR(32) NOT NULL,
  "auth_tag" VARCHAR(32) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ai_messages_pkey" PRIMARY KEY ("message_id")
);
CREATE INDEX "ai_messages_conversation_id_created_at_idx"
  ON "ai_messages"("conversation_id", "created_at");
ALTER TABLE "ai_messages" ADD CONSTRAINT "ai_messages_conversation_id_fkey"
  FOREIGN KEY ("conversation_id") REFERENCES "ai_conversations"("conversation_id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ai_consents" (
  "consent_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "provider" VARCHAR(40) NOT NULL,
  "policy_version" VARCHAR(40) NOT NULL,
  "consented_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "revoked_at" TIMESTAMP(3),
  CONSTRAINT "ai_consents_pkey" PRIMARY KEY ("consent_id")
);
CREATE UNIQUE INDEX "ai_consents_user_id_provider_policy_version_key"
  ON "ai_consents"("user_id", "provider", "policy_version");
CREATE INDEX "ai_consents_user_id_provider_revoked_at_idx"
  ON "ai_consents"("user_id", "provider", "revoked_at");
ALTER TABLE "ai_consents" ADD CONSTRAINT "ai_consents_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ai_usage_counters" (
  "counter_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "usage_date" DATE NOT NULL,
  "request_count" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "ai_usage_counters_pkey" PRIMARY KEY ("counter_id")
);
CREATE UNIQUE INDEX "ai_usage_counters_user_id_usage_date_key"
  ON "ai_usage_counters"("user_id", "usage_date");
ALTER TABLE "ai_usage_counters" ADD CONSTRAINT "ai_usage_counters_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "ai_access_logs" (
  "log_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "facility_id" TEXT,
  "conversation_id" TEXT,
  "action" VARCHAR(40) NOT NULL,
  "provider" VARCHAR(40),
  "model" VARCHAR(120),
  "status" VARCHAR(24) NOT NULL,
  "input_tokens" INTEGER,
  "output_tokens" INTEGER,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ai_access_logs_pkey" PRIMARY KEY ("log_id")
);
CREATE INDEX "ai_access_logs_user_id_created_at_idx" ON "ai_access_logs"("user_id", "created_at");
CREATE INDEX "ai_access_logs_facility_id_created_at_idx" ON "ai_access_logs"("facility_id", "created_at");
ALTER TABLE "ai_access_logs" ADD CONSTRAINT "ai_access_logs_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ai_access_logs" ADD CONSTRAINT "ai_access_logs_facility_id_fkey"
  FOREIGN KEY ("facility_id") REFERENCES "health_facilities"("facility_id") ON DELETE SET NULL ON UPDATE CASCADE;
