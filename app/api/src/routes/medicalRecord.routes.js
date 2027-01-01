import { Router } from "express";
import AuthController from "../controllers/auth.controller.js";
import MedicalRecordController from "../controllers/medicalRecord.controller.js";

const router = Router();
router.use("/api/medical-records", AuthController.requireSignin);
router.get("/api/medical-records", MedicalRecordController.list);
router.post("/api/medical-records", MedicalRecordController.create);
router.put("/api/medical-records/:recordId", MedicalRecordController.update);
router.delete("/api/medical-records/:recordId", MedicalRecordController.remove);

export default router;
