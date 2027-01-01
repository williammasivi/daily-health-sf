import { Router } from "express";
import AuthController from "../controllers/auth.controller.js";
import AppointmentController from "../controllers/appointment.controller.js";

const router = Router();
router.use("/api/appointments", AuthController.requireSignin);
router.get("/api/appointments", AppointmentController.list);
router.post("/api/appointments", AppointmentController.create);
router.put("/api/appointments/:appointmentId", AppointmentController.update);
router.delete("/api/appointments/:appointmentId", AppointmentController.remove);

export default router;
