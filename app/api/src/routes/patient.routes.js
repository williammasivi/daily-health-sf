import { Router } from "express";
import AuthController from "../controllers/auth.controller.js";
import PatientController from "../controllers/patient.controller.js";

const router = Router();

router.use("/api/patients", AuthController.requireSignin);
router.get("/api/patients", PatientController.list);
router.post("/api/patients", PatientController.create);
router.put("/api/patients/:patientId", PatientController.update);
router.delete("/api/patients/:patientId", PatientController.remove);

export default router;
