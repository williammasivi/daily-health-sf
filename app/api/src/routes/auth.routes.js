import { Router } from "express";
import AuthController from "../controllers/auth.controller.js";

const router = Router();

router.post("/auth/validate-token", AuthController.validateToken);
router.post("/auth/signin", AuthController.signin);\nrouter.post("/auth/email/request-code", AuthController.requestEmailCode);\nrouter.post("/auth/email/verify-code", AuthController.verifyEmailCode);
router.post("/auth/google", AuthController.signinWithGoogle);
router.post("/auth/signout", AuthController.signout);

export default router;
