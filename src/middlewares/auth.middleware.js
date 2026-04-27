import jwt from "jsonwebtoken";

export const protect = (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(" ")[1];
        if (!token) throw new Error("No token");

        const decoded = jwt.verify(token, "ACCESS_SECRET");

        req.user = decoded;
        next();
    } catch (err) {
        res.status(401).json({ message: "Unauthorized" });
    }
};