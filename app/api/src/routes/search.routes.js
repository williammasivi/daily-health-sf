import { Router } from "express";
import AuthController from "../controllers/auth.controller.js";
import SearchController from "../controllers/search.controller.js";

const router = Router();
router.get("/api/search", AuthController.requireSignin, SearchController.search);
export default router;
