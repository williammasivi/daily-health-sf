import { Router } from "express";
import UserController from "../controllers/user.controller.js";
import AuthController from "../controllers/auth.controller.js";

const router = Router();

router.post("/api/users", UserController.create);
router.get("/api/users", AuthController.requireSignin, AuthController.requireAdmin, UserController.list);

router.route("/api/users/:userId")
  .all(AuthController.requireSignin, AuthController.hasAuthorization)
  .get(UserController.read)
  .put(UserController.update)
  .delete(UserController.remove);

router.param("userId", UserController.userById);

export default router;
