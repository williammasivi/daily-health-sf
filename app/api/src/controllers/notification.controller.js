import client from "../client.js";

export default class NotificationController {
  static async list(req, res) {
    try {
      const [notifications, unreadCount] = await Promise.all([
        client.notification.findMany({
          where: { ownerId: req.auth.userId },
          orderBy: { createdAt: "desc" },
          take: 30,
          select: { notificationId: true, title: true, body: true, type: true, href: true, readAt: true, createdAt: true },
        }),
        client.notification.count({ where: { ownerId: req.auth.userId, readAt: null } }),
      ]);
      return res.status(200).json({ notifications, unreadCount });
    } catch (error) {
      console.error("Notification list failed:", error);
      return res.status(503).json({ message: "Impossible de charger les notifications." });
    }
  }

  static async markRead(req, res) {
    try {
      const result = await client.notification.updateMany({
        where: { notificationId: req.params.notificationId, ownerId: req.auth.userId, readAt: null },
        data: { readAt: new Date() },
      });
      if (!result.count) {
        const existing = await client.notification.findFirst({
          where: { notificationId: req.params.notificationId, ownerId: req.auth.userId },
          select: { notificationId: true, readAt: true },
        });
        if (!existing) return res.status(404).json({ message: "Notification introuvable." });
        return res.status(200).json({ notification: existing });
      }
      return res.status(200).json({ notification: { notificationId: req.params.notificationId, readAt: new Date() } });
    } catch (error) {
      console.error("Notification read update failed:", error);
      return res.status(503).json({ message: "Impossible de marquer cette notification comme lue." });
    }
  }

  static async markAllRead(req, res) {
    try {
      await client.notification.updateMany({
        where: { ownerId: req.auth.userId, readAt: null },
        data: { readAt: new Date() },
      });
      return res.status(200).json({ message: "Toutes les notifications ont été marquées comme lues." });
    } catch (error) {
      console.error("Notifications bulk read update failed:", error);
      return res.status(503).json({ message: "Impossible de mettre à jour les notifications." });
    }
  }
}
