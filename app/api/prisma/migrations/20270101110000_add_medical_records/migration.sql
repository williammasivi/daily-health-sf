CREATE TABLE "medical_records" (
  "record_id" TEXT NOT NULL,
  "owner_id" TEXT NOT NULL,
  "patient_id" TEXT NOT NULL,
  "record_type" VARCHAR(40) NOT NULL,
  "title" VARCHAR(160) NOT NULL,
  "content" TEXT NOT NULL,
  "diagnosis" VARCHAR(2000),
  "treatment" VARCHAR(2000),
  "recorded_at" TIMESTAMP(3) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "medical_records_pkey" PRIMARY KEY ("record_id")
);
CREATE INDEX "medical_records_owner_id_recorded_at_idx" ON "medical_records"("owner_id", "recorded_at");
CREATE INDEX "medical_records_patient_id_recorded_at_idx" ON "medical_records"("patient_id", "recorded_at");
ALTER TABLE "medical_records" ADD CONSTRAINT "medical_records_owner_id_fkey"
FOREIGN KEY ("owner_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "medical_records" ADD CONSTRAINT "medical_records_patient_id_fkey"
FOREIGN KEY ("patient_id") REFERENCES "patients"("patient_id") ON DELETE CASCADE ON UPDATE CASCADE;
