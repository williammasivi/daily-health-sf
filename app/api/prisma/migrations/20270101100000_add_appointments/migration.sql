CREATE TABLE "appointments" (
  "appointment_id" TEXT NOT NULL,
  "owner_id" TEXT NOT NULL,
  "patient_id" TEXT,
  "title" VARCHAR(140) NOT NULL,
  "starts_at" TIMESTAMP(3) NOT NULL,
  "duration_minutes" INTEGER NOT NULL DEFAULT 30,
  "status" TEXT NOT NULL DEFAULT 'PLANIFIE',
  "notes" VARCHAR(1000),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "appointments_pkey" PRIMARY KEY ("appointment_id")
);

CREATE INDEX "appointments_owner_id_starts_at_idx" ON "appointments"("owner_id", "starts_at");
CREATE INDEX "appointments_patient_id_idx" ON "appointments"("patient_id");

ALTER TABLE "appointments"
ADD CONSTRAINT "appointments_owner_id_fkey"
FOREIGN KEY ("owner_id") REFERENCES "user"("user_id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "appointments"
ADD CONSTRAINT "appointments_patient_id_fkey"
FOREIGN KEY ("patient_id") REFERENCES "patients"("patient_id")
ON DELETE SET NULL ON UPDATE CASCADE;
