CREATE TABLE "push_subscriptions" (
  "subscription_id" TEXT NOT NULL,
  "owner_id" TEXT NOT NULL,
  "endpoint" TEXT NOT NULL,
  "p256dh" VARCHAR(255) NOT NULL,
  "auth" VARCHAR(255) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "push_subscriptions_pkey" PRIMARY KEY ("subscription_id")
);
CREATE UNIQUE INDEX "push_subscriptions_endpoint_key" ON "push_subscriptions"("endpoint");
CREATE INDEX "push_subscriptions_owner_id_idx" ON "push_subscriptions"("owner_id");
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_owner_id_fkey"
  FOREIGN KEY ("owner_id") REFERENCES "user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "notification_deliveries" (
  "delivery_id" TEXT NOT NULL,
  "horaire_id" TEXT NOT NULL,
  "delivery_date" DATE NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "notification_deliveries_pkey" PRIMARY KEY ("delivery_id")
);
CREATE UNIQUE INDEX "notification_deliveries_horaire_id_delivery_date_key"
  ON "notification_deliveries"("horaire_id", "delivery_date");
ALTER TABLE "notification_deliveries" ADD CONSTRAINT "notification_deliveries_horaire_id_fkey"
  FOREIGN KEY ("horaire_id") REFERENCES "horaire"("horaire_id") ON DELETE CASCADE ON UPDATE CASCADE;
