import * as userService from "../services/user.service.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";


// SIGNUP
export const signup = asyncHandler(async (req, res) => {
    const user = await userService.signup(req.body);
    console.log("REGISTER ROUTE HIT");

    res.status(201).json(
        new ApiResponse(201, "User created successfully", user)
    );
});

// VERIFY EMAIL
export const verifyEmail = asyncHandler(async (req, res) => {
    const { token } = req.params;

    await userService.verifyEmail(token);

    res.status(200).json(
        new ApiResponse(200, "Email verified successfully")
    );
});

// RESEND VERIFICATION
export const resendVerification = asyncHandler(async (req, res) => {
    const { email } = req.body;

    if (!email) {
        throw new ApiError(400, "Email is required");
    }

    await userService.resendVerification(email);

    res.status(200).json(
        new ApiResponse(
            200,
            "If that account exists and is unverified, a new verification email has been sent"
        )
    );
});


// LOGIN
export const login = asyncHandler(async (req, res) => {
    const data = await userService.login(req.body);
    console.log("LOGIN ROUTE HIT");

    res.status(200).json(
        new ApiResponse(200, "Login successful", data)
    );
});

// REFRESH TOKEN
export const refresh = asyncHandler(async (req, res) => {
    const { refreshToken: oldRefreshToken } = req.body;

    const { accessToken, refreshToken: newRefreshToken } =
        await userService.refresh(oldRefreshToken);

    res.status(200).json(
        new ApiResponse(200, "Token refreshed", {
            accessToken,
            refreshToken: newRefreshToken
        })
    );
});

// LOGOUT
export const logout = asyncHandler(async (req, res) => {
    const userId = req.user.id;

    await userService.logout(userId);

    res.status(200).json(
        new ApiResponse(200, "Logged out successfully")
    );
});

// FORGOT PASSWORD
export const forgotPassword = asyncHandler(async (req, res) => {
    const { email } = req.body;

    await userService.forgotPassword(email);

    //  Deliberately the same answer whether or not the
    //  email exists - no account enumeration.
    res.status(200).json(
        new ApiResponse(
            200,
            "If that email is registered, a reset code has been sent"
        )
    );
});

// RESET PASSWORD
export const resetPassword = asyncHandler(async (req, res) => {
    const { email, code, password } = req.body;

    await userService.resetPassword(email, code, password);

    res.status(200).json(
        new ApiResponse(200, "Password reset successful")
    );
});