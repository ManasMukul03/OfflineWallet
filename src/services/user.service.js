import User from "../models/user.model.js";
import bcrypt from "bcrypt";
import { generateAccessToken, generateRefreshToken } from "../utils/jwt.js";
import crypto from "crypto";
import { sendEmail } from "../utils/email.js";
import ApiError from "../utils/ApiError.js";


export const signup = async ({ name, email, password }) => {
    const existingUser = await User.findOne({ email });
    if (existingUser) throw new ApiError(400, "User already exists");

    // 🔐 generate raw token
    const rawToken = crypto.randomBytes(32).toString("hex");

    // 🔐 hash token before saving
    const hashedToken = crypto
        .createHash("sha256")
        .update(rawToken)
        .digest("hex");

    const user = await User.create({
        name,
        email,
        password,
        verificationToken: hashedToken,
        verificationTokenExpiry: Date.now() + 10 * 60 * 1000
    });

    const verificationUrl = `http://localhost:${process.env.PORT}/api/v1/users/verify/${rawToken}`;
    console.log("Sending email to:", user.email);
    console.log(process.env.EMAIL_USER);
    console.log(process.env.EMAIL_PASS);

    await sendEmail(
        user.email,
        "Verify your email",
        `Click to verify: ${verificationUrl}`
    );

    return user;
};

export const login = async ({ email, password }) => {
    console.log("input:",email,password);
    const user = await User.findOne({ email }).select("+password");
    if (!user) throw new ApiError(401, "Invalid credentials");

    if (!user.isVerified) {
        throw new ApiError(403, "Please verify your email first");
    }

    console.log("Stored password:", user.password);

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new ApiError(401, "Invalid credentials");

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    user.refreshToken = refreshToken;
    await user.save();

    return {
        user,
        accessToken,
        refreshToken
    };
};

export const logout = async (userId) => {
    const user = await User.findById(userId);

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    user.refreshToken = null;
    await user.save();

    return true;
};

export const verifyEmail = async (token) => {

    console.log("Incoming token:", token);

    // 🔐 HASH the incoming token
    const hashedToken = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

    console.log("Hashed token:", hashedToken);

    const user = await User.findOne({
        verificationToken: hashedToken, // ✅ FIXED
        verificationTokenExpiry: { $gt: Date.now() }
    });

    console.log("User found:", user);

    if (!user) {
        throw new ApiError(400, "Invalid or expired token");
    }

    user.isVerified = true;
    user.verificationToken = null;
    user.verificationTokenExpiry = null;

    await user.save();

    return user;
};



export const forgotPassword = async (email) => {
    const user = await User.findOne({ email });

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    // 🔐 generate raw token
    const rawToken = crypto.randomBytes(32).toString("hex");

    // 🔐 hash token
    const hashedToken = crypto
        .createHash("sha256")
        .update(rawToken)
        .digest("hex");

    // 💾 save hashed token
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpiry = Date.now() + 10 * 60 * 1000;

    await user.save();

    // 📧 send email
    const resetUrl = `http://localhost:${process.env.PORT}/api/v1/users/reset-password/${rawToken}`;

    await sendEmail(
        user.email,
        "Reset your password",
        `Click here to reset password: ${resetUrl}`
    );

    return true;
};

export const resetPassword = async (token, newPassword) => {
    // 🔐 hash incoming token
    const hashedToken = crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");

    const user = await User.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpiry: { $gt: Date.now() }
    });

    if (!user) return true;

    // 🔐 update password
    user.password = newPassword;

    // ❌ clear token
    user.resetPasswordToken = null;
    user.resetPasswordExpiry = null;
    user.refreshTokens = [];

    await user.save();

    return true;
};

export const refresh = async (refreshToken) => {
    const hashedToken = crypto
        .createHash("sha256")
        .update(refreshToken)
        .digest("hex");

    const user = await User.findOne({
        "refreshTokens.token": hashedToken
    });

    // ❌ Token not found → reuse attack
    if (!user) {
        throw new ApiError(401, "Token reuse detected");
    }

    // 🔄 REMOVE old token
    user.refreshTokens = user.refreshTokens.filter(
        (t) => t.token !== hashedToken
    );

    // 🔑 Generate new tokens
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    // 🔐 Hash new refresh token
    const newHashedToken = crypto
        .createHash("sha256")
        .update(newRefreshToken)
        .digest("hex");

    // 💾 Save new token
    user.refreshTokens.push({
        token: newHashedToken,
        createdAt: new Date()
    });

    await user.save();

    return {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken
    };
};