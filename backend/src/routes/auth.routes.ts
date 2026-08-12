import { Router } from "express";
import { AuthController } from "../controllers/auth.controller";
import { Validator } from "../validators";
import { authenticate } from "../middlewares/auth.middleware";

const router = Router();

router.post("/login", Validator.login, AuthController.login);
router.post("/register", AuthController.register);
router.post("/verify-otp", AuthController.verifyOTP);
router.post("/resend-otp", AuthController.resendOTP);
router.post("/logout", authenticate, AuthController.logout);
router.post("/refresh", AuthController.refresh);
router.post("/forgot-password", AuthController.forgotPassword);
router.post("/reset-password", AuthController.resetPassword);
router.post("/change-password", authenticate, AuthController.changePassword);
router.get("/me", authenticate, AuthController.me);

export default router;
