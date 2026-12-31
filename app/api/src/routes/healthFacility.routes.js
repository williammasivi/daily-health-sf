import { Router } from "express";
import AuthController from "../controllers/auth.controller.js";
import HealthFacilityController from "../controllers/healthFacility.controller.js";
const router=Router();
router.get("/api/health-facilities/pending",AuthController.requireSignin,AuthController.requireAdmin,HealthFacilityController.pending);
router.patch("/api/health-facilities/:facilityId/verification",AuthController.requireSignin,AuthController.requireAdmin,HealthFacilityController.setVerification);
router.get("/api/health-facilities",HealthFacilityController.list);
router.post("/api/health-facilities",AuthController.requireSignin,HealthFacilityController.create);
export default router;