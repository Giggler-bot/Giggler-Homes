import { Router } from "express";

import {
  loginController,
  registerController,
  getMeController,
  refreshController,
  logoutController,
  logoutAllController,
  revokeSessionController,
  getSessionsController,
} from "./auth.controller.js";
import { authenticate } from "../../middleware/authenticate.js";

const authRouter = Router();

authRouter.post("/register", registerController);
authRouter.post("/login", loginController);
authRouter.post('/refresh', refreshController)
authRouter.get("/me", authenticate, getMeController);
authRouter.post("/logout", authenticate, logoutController);
authRouter.post("/logout-all", authenticate, logoutAllController);

authRouter.get("/sessions", authenticate, getSessionsController);

authRouter.delete(
  "/sessions/:sessionId",
  authenticate,
  revokeSessionController,
);

export default authRouter;
