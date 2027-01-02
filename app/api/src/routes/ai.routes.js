import { Router } from "express";
import AuthController from "../controllers/auth.controller.js";
import AIController from "../controllers/ai.controller.js";

const router = Router();

router.use("/api/ai", AuthController.requireSignin);
router.get("/api/ai/facilities", AIController.facilities);
router.post("/api/ai/facilities/:facilityId/members", AIController.addFacilityMember);
router.get("/api/ai/consent", AIController.consentStatus);
router.post("/api/ai/consent", AIController.setConsent);
router.get("/api/ai/conversations", AIController.listConversations);
router.post("/api/ai/conversations", AIController.createConversation);
router.get("/api/ai/conversations/:conversationId/messages", AIController.messages);
router.post("/api/ai/conversations/:conversationId/messages", AIController.sendMessage);
router.delete("/api/ai/conversations/:conversationId", AIController.deleteConversation);

export default router;
