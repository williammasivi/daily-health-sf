import { Router } from "express";
import AuthController from "../controllers/auth.controller.js";
import HoraireController from "../controllers/horaire.controller.js";

const router = Router();

router.use("/api/horaires", AuthController.requireSignin);
router.route("/api/horaires/:id")
  .put(HoraireController.update)
  .delete(HoraireController.remove);
router.route("/api/horaires")
  .post(HoraireController.create)
  .get(HoraireController.list);

export default router;
