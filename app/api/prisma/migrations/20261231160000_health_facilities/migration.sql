CREATE TYPE "FacilityType" AS ENUM ('HOSPITAL','HEALTH_CENTER','CLINIC','PHARMACY','LABORATORY','MATERNITY','EMERGENCY','OTHER');
CREATE TYPE "FacilityVerification" AS ENUM ('PENDING','VERIFIED','REJECTED');
CREATE TABLE "health_facilities" (
"facility_id" TEXT NOT NULL,"name" VARCHAR(160) NOT NULL,"type" "FacilityType" NOT NULL,
"country" VARCHAR(80) NOT NULL,"province" VARCHAR(100),"city" VARCHAR(100) NOT NULL,
"address" VARCHAR(220) NOT NULL,"latitude" DOUBLE PRECISION NOT NULL,"longitude" DOUBLE PRECISION NOT NULL,
"phone" VARCHAR(40),"email" VARCHAR(160),"website" VARCHAR(200),
"services" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],"opening_hours" VARCHAR(240),
"verification" "FacilityVerification" NOT NULL DEFAULT 'PENDING',"created_by" TEXT NOT NULL,
"created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"updated_at" TIMESTAMP(3) NOT NULL,
CONSTRAINT "health_facilities_pkey" PRIMARY KEY ("facility_id"));
CREATE INDEX "health_facilities_city_type_idx" ON "health_facilities"("city","type");
CREATE INDEX "health_facilities_verification_idx" ON "health_facilities"("verification");
CREATE INDEX "health_facilities_created_by_idx" ON "health_facilities"("created_by");
ALTER TABLE "health_facilities" ADD CONSTRAINT "health_facilities_created_by_fkey"
FOREIGN KEY ("created_by") REFERENCES "user"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;