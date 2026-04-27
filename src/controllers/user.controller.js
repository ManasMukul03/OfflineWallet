import * as userService from "../services/user.service.js";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import { generateAccessToken } from "../utils/jwt.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";


// ✅ SIGNUP
export const signup = asyncHandler(async (req, res) => {
    const user = await userService.signup(req.body);

    res.status(201).json(
        new ApiResponse(201, "User created successfully", user)
    );
});
//verify email
export const verifyEmail = asyncHandler(async (req, res) => {
    const { token } = req.params;

    await userService.verifyEmail(token);

    res.status(200).json(
        new ApiResponse(200, "Email verified successfully")
    );
});

// ✅ LOGIN
export const login = asyncHandler(async (req, res) => {
    const data = await userService.login(req.body);

    res.status(200).json(
        new ApiResponse(200, "Login successful", data)
    );
});

// 🔄 REFRESH TOKEN
export const refresh = asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;

    const { accessToken, refreshToken: newRefreshToken } =
        await userService.refresh(refreshToken);

    res.status(200).json(
        new ApiResponse(200, "Token refreshed", {
            accessToken,
            refreshToken: newRefreshToken
        })
    );
});

// 🚪 LOGOUT
export const logout = asyncHandler(async (req, res) => {
    const userId = req.user.id;

    await userService.logout(userId);

    res.json({
        success: true,
        message: "Logged out successfully"
    });
});

export const forgotPassword = asyncHandler(async (req, res) => {
    const { email } = req.body;

    await userService.forgotPassword(email);

    res.status(200).json(
        new ApiResponse(200, "Reset email sent")
    );
});

export const resetPassword = asyncHandler(async (req, res) => {
    const { token } = req.params;
    const { password } = req.body;

    await userService.resetPassword(token, password);

    res.status(200).json(
        new ApiResponse(200, "Password reset successful")
    );
});