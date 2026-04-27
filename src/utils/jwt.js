import jwt from "jsonwebtoken";

export const generateAccessToken = (user) => {
    return jwt.sign(
        { id: user._id, role: user.role },
        "ACCESS_SECRET",
        { expiresIn: "15m" }
    );
};

export const generateRefreshToken = (user) => {
    return jwt.sign(
        { id: user._id },
        "REFRESH_SECRET",
        { expiresIn: "7d" }
    );
};