import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

export const protect = async (
    req,
    res,
    next
) => {

    let token;

    // 🔍 Get token from header
    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith("Bearer")
    ) {

        token =
            req.headers.authorization.split(" ")[1];
    }

    console.log("TOKEN:", token);

    if (!token) {

        return res.status(401).json({
            success: false,
            message: "Not authorized, no token"
        });
    }

    try {

        // 🔐 Verify token
        const decoded = jwt.verify(
            token,
            process.env.ACCESS_SECRET
        );

        console.log("DECODED:", decoded);

        // 👤 Get user
        const user = await User.findById(
            decoded.id
        ).select("-password");

        console.log("USER:", user);

        if (!user) {

            return res.status(401).json({
                success: false,
                message: "User not found"
            });
        }

        req.user = user;

        next();

    } catch (error) {

        console.log("AUTH ERROR:", error);

        return res.status(401).json({
            success: false,
            message: "Invalid token"
        });
    }
};