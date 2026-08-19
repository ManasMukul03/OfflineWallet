import User from "../models/user.model.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { generateAccessToken, generateRefreshToken } from "../utils/jwt.js";
import crypto from "crypto";
import { sendEmail } from "../utils/email.js";
import ApiError from "../utils/ApiError.js";
import Wallet from "../models/wallet.model.js";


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

    await Wallet.create({
        userId: user._id,
        totalBalance: 5000,
        availableBalance: 5000,
        reservedOfflineBalance: 0
    });

    const baseUrl =
        process.env.APP_BASE_URL ||
        `http://localhost:${process.env.PORT}`;

    const verificationUrl = `${baseUrl}/api/v1/users/verify/${rawToken}`;

    console.log("Sending email to:", user.email);
    console.log(process.env.EMAIL_USER);
    console.log(process.env.EMAIL_PASS);

    await sendEmail(
        user.email,
        "Verify your email",
        `Click to verify: ${verificationUrl}`
    );

    const safeUser = user.toObject();

    delete safeUser.password;

    return safeUser;
};

export const login = async ({ email, password }) => {

    const user = await User.findOne({ email }).select("+password");

    if (!user) throw new ApiError(401, "Invalid credentials");

    if (!user.isVerified) {
        throw new ApiError(403, "Please verify your email first");
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) throw new ApiError(401, "Invalid credentials");

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // 🔐 store only the HASH of the refresh token
    const hashedToken = crypto
        .createHash("sha256")
        .update(refreshToken)
        .digest("hex");

    user.refreshTokens.push({
        token: hashedToken,
        createdAt: new Date()
    });

    await user.save();

    // 🛡️ never send secrets to the client
    return {
        user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            isVerified: user.isVerified
        },
        accessToken,
        refreshToken
    };
};

export const logout = async (userId) => {

    const user = await User.findById(userId);

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    //  clear every refresh token for this user
    user.refreshTokens = [];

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


export const resendVerification = async (email) => {

    const user = await User.findOne({ email });

    //  Do not reveal whether the account exists
    if (!user) return true;

    if (user.isVerified) {
        throw new ApiError(400, "Email is already verified. Please log in.");
    }

    // 🔐 issue a fresh token
    const rawToken = crypto.randomBytes(32).toString("hex");

    const hashedToken = crypto
        .createHash("sha256")
        .update(rawToken)
        .digest("hex");

    user.verificationToken = hashedToken;
    user.verificationTokenExpiry = Date.now() + 10 * 60 * 1000;

    await user.save();

    const baseUrl =
        process.env.APP_BASE_URL ||
        `http://localhost:${process.env.PORT}`;

    const verificationUrl =
        `${baseUrl}/api/v1/users/verify/${rawToken}`;

    await sendEmail(
        user.email,
        "Verify your email",
        `Click to verify: ${verificationUrl}`
    );

    return true;
};




export const forgotPassword = async (email) => {

    const user = await User.findOne({ email });

    //  Never reveal whether an email is registered.
    if (!user) return true;

    //  6-digit code - short enough to type on a phone
    const code = String(crypto.randomInt(100000, 1000000));

    //  only the HASH of the code is stored
    user.resetPasswordToken = crypto
        .createHash("sha256")
        .update(code)
        .digest("hex");

    user.resetPasswordExpiry = Date.now() + 10 * 60 * 1000;
    user.resetAttempts = 0;

    await user.save();

    await sendEmail(
        user.email,
        "Your password reset code",
        "Your password reset code is " + code +
        "\n\nIt expires in 10 minutes." +
        "\nIf you did not request this, ignore this email."
    );

    return true;
};

export const resetPassword = async (email, code, newPassword) => {

    if (!email || !code || !newPassword) {
        throw new ApiError(
            400,
            "Email, code and new password are required"
        );
    }

    if (String(newPassword).length < 6) {
        throw new ApiError(
            400,
            "Password must be at least 6 characters"
        );
    }

    const user = await User.findOne({ email });

    if (
        !user ||
        !user.resetPasswordToken ||
        !user.resetPasswordExpiry ||
        user.resetPasswordExpiry < Date.now()
    ) {
        throw new ApiError(400, "Invalid or expired code");
    }

    //  A 6-digit code is only safe if it cannot be brute forced.
    if (user.resetAttempts >= 5) {

        user.resetPasswordToken = null;
        user.resetPasswordExpiry = null;

        await user.save();

        throw new ApiError(
            400,
            "Too many attempts. Request a new code."
        );
    }

    const hashed = crypto
        .createHash("sha256")
        .update(String(code))
        .digest("hex");

    if (hashed !== user.resetPasswordToken) {

        user.resetAttempts += 1;

        await user.save();

        throw new ApiError(400, "Invalid or expired code");
    }

    //  the pre-save hook hashes this
    user.password = newPassword;

    user.resetPasswordToken = null;
    user.resetPasswordExpiry = null;
    user.resetAttempts = 0;

    //  changing the password logs out every device
    user.refreshTokens = [];

    await user.save();

    return true;
};

export const refresh = async (refreshToken) => {

    if (!refreshToken) {
        throw new ApiError(401, "Refresh token is required");
    }

    // 🔐 reject forged or expired tokens before touching the DB
    try {
        jwt.verify(refreshToken, process.env.REFRESH_SECRET);
    } catch {
        throw new ApiError(401, "Invalid or expired refresh token");
    }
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