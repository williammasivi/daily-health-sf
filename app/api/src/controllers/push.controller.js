import { timingSafeEqual } from "node:crypto";
import client from "../client.js";
import webpush from "web-push";

function pushReady() {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:support@dailyhealth.app", publicKey, privateKey);
  return true;
}

function localClock() {
  const timeZone = process.env.MEDICATION_TIME_ZONE || "Africa/Lubumbashi";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    date: new Date(Date.UTC(Number(value.year), Number(value.month) - 1, Number(value.day))),
    time: value.hour + ":" + value.minute,
  };
}

function sameSecret(received, expected) {
  if (!received || !expected) return false;
  const left = Buffer.from(received);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export default class PushController {
  static publicKey(_req, res) {
    if (!process.env.VAPID_PUBLIC_KEY) {
      return res.status(503).json({ message: "Les notifications ne sont pas encore configurées." });
    }
    return res.status(200).json({ publicKey: process.env.VAPID_PUBLIC_KEY });
  }

  static async status(req, res) {
    try {
      const count = await client.pushSubscription.count({ where: { ownerId: req.auth.userId } });
      return res.status(200).json({ enabled: count > 0, devices: count });
    } catch {
      return res.status(503).json({ message: "État des notifications indisponible." });
    }
  }

  static async subscribe(req, res) {
    const { endpoint, keys } = req.body || {};
    if (typeof endpoint !== "string" || !endpoint.startsWith("https://") ||
        typeof keys?.p256dh !== "string" || typeof keys?.auth !== "string" ||
        endpoint.length > 4096 || keys.p256dh.length > 255 || keys.auth.length > 255) {
      return res.status(400).json({ message: "Abonnement de notification invalide." });
    }
    try {
      await client.pushSubscription.upsert({
        where: { endpoint },
        create: { ownerId: req.auth.userId, endpoint, p256dh: keys.p256dh, auth: keys.auth },
        update: { ownerId: req.auth.userId, p256dh: keys.p256dh, auth: keys.auth },
      });
      return res.status(201).json({ message: "Notifications activées sur cet appareil." });
    } catch (error) {
      console.error("Push subscription save failed:", error);
      return res.status(503).json({ message: "Impossible d'enregistrer cet appareil." });
    }
  }

  static async unsubscribe(req, res) {
    const endpoint = req.body?.endpoint;
    if (typeof endpoint !== "string" || !endpoint.startsWith("https://")) {
      return res.status(400).json({ message: "Abonnement invalide." });
    }
    try {
      await client.pushSubscription.deleteMany({ where: { ownerId: req.auth.userId, endpoint } });
      return res.status(200).json({ message: "Notifications désactivées sur cet appareil." });
    } catch {
      return res.status(503).json({ message: "Impossible de désactiver les notifications." });
    }
  }

  static async dispatch(req, res) {
    if (!sameSecret(req.get("x-push-cron-secret"), process.env.PUSH_CRON_SECRET)) {
      return res.status(401).json({ message: "Non autorisé." });
    }
    if (!pushReady()) return res.status(503).json({ message: "Service Push non configuré." });

    const { date, time } = localClock();
    try {
      const reminders = await client.horaire.findMany({
        where: { heures: time, ownerId: { not: null } },
        select: { horaireId: true, horaireTitle: true, ownerId: true },
      });
      if (!reminders.length) return res.status(200).json({ sent: 0, due: 0, time });

      const alreadySent = await client.notificationDelivery.findMany({
        where: { horaireId: { in: reminders.map((item) => item.horaireId) }, deliveryDate: date },
        select: { horaireId: true },
      });
      const sentIds = new Set(alreadySent.map((item) => item.horaireId));
      let sent = 0;
      let attempted = 0;

      for (const reminder of reminders) {
        if (sentIds.has(reminder.horaireId)) continue;
        const subscriptions = await client.pushSubscription.findMany({ where: { ownerId: reminder.ownerId } });
        let delivered = 0;
        for (const subscription of subscriptions) {
          attempted += 1;
          try {
            await webpush.sendNotification(subscription, JSON.stringify({
              title: "Rappel de médicament",
              body: "C'est l'heure de votre rappel de santé.",
              tag: "medication-" + reminder.horaireId,
              data: { url: "/medicationreminder", reminderId: reminder.horaireId },
            }), { TTL: 3600, urgency: "high" });
            delivered += 1;
          } catch (error) {
            if (error.statusCode === 404 || error.statusCode === 410) {
              await client.pushSubscription.deleteMany({ where: { subscriptionId: subscription.subscriptionId } });
            } else {
              console.error("Push delivery failed:", error.statusCode || error.message);
            }
          }
        }
        if (delivered > 0) {
          await client.notificationDelivery.create({
            data: { horaireId: reminder.horaireId, deliveryDate: date },
          });
          await client.notification.create({
            data: {
              ownerId: reminder.ownerId,
              title: "Rappel de médicament envoyé",
              body: "Votre rappel « " + reminder.horaireTitle + " » a été envoyé sur vos appareils.",
              type: "medication-reminder",
              href: "/medicationreminder",
            },
          }).catch((error) => console.error("Medication notification inbox write failed:", error));
          sent += delivered;
        }
      }
      return res.status(200).json({ sent, attempted, due: reminders.length, time });
    } catch (error) {
      console.error("Medication push dispatch failed:", error);
      return res.status(503).json({ message: "Échec temporaire de distribution des notifications." });
    }
  }
}
