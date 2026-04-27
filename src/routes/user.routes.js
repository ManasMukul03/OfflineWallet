import express from "express";
import {
    signup,
    login,
    refresh,
    logout,
    verifyEmail,forgotPassword,resetPassword
} from "../controllers/user.controller.js";
import { protect } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/refresh", refresh);
router.get("/verify/:token", verifyEmail);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);
router.post("/logout", protect, logout);

// test protected route
router.get("/profile", protect, (req, res) => {
    res.json({ user: req.user });
});

export default router;