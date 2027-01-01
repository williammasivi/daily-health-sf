import { Router } from "express";
import AuthController from "../controllers/auth.controller.js";
import PushController from "../controllers/push.controller.js";

const router = Router();
router.get("/api/push/public-key", PushController.publicKey);
router.post("/api/internal/push/dispatch", PushController.dispatch);
router.use("/api/push-subscriptions", AuthController.requireSignin);
router.get("/api/push-subscriptions/status", PushController.status);
router.post("/api/push-subscriptions", PushController.subscribe);
router.delete("/api/push-subscriptions", PushController.unsubscribe);
export default router;
