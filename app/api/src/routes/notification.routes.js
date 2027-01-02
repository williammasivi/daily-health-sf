import { Router } from "express";
import AuthController from "../controllers/auth.controller.js";
import NotificationController from "../controllers/notification.controller.js";

const router = Router();
router.use("/api/notifications", AuthController.requireSignin);
router.get("/api/notifications", NotificationController.list);
router.patch("/api/notifications/read-all", NotificationController.markAllRead);
router.patch("/api/notifications/:notificationId/read", NotificationController.markRead);
export default router;
