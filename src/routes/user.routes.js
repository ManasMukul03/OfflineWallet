import express from "express";
import {
    signup,
    login,
    refresh,
    logout,
    verifyEmail,
    forgotPassword,
    resetPassword,
    resendVerification
} from "../controllers/user.controller.js";

import { protect } from "../middlewares/protect.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/refresh", refresh);
router.get("/verify/:token", verifyEmail);
router.post("/resend-verification", resendVerification);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/logout", protect, logout);

// test protected route
router.get("/profile", protect, (req, res) => {
    res.json({ user: req.user });
});

export default router;