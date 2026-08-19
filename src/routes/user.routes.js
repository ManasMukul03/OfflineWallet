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
import { toSafeUser } from "../services/user.service.js";
import ApiResponse from "../utils/ApiResponse.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/refresh", refresh);
router.get("/verify/:token", verifyEmail);
router.post("/resend-verification", resendVerification);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/logout", protect, logout);

//  never return the raw user document - it carries
//  refresh token hashes and reset tokens
router.get("/profile", protect, (req, res) => {
    res.json(
        new ApiResponse(200, "Profile", toSafeUser(req.user))
    );
});

export default router;