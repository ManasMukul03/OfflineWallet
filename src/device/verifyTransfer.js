import crypto from "node:crypto";

import { verifyToken } from "../utils/verifyToken.js";

export const verifyTransfer = (proof) => {

    const { signature, ...proofData } = proof;

    // 🔐 Step 1: verify proof integrity
    const expectedSignature = crypto
        .createHash("sha256")
        .update(JSON.stringify(proofData))
        .digest("hex");

    if (expectedSignature !== signature) {
        throw new Error("Invalid proof signature");
    }

    // 🔐 Step 2: basic validations
    if (!proof.tokens || proof.tokens.length === 0) {
        throw new Error("No tokens provided");
    }

    if (proof.senderId === proof.receiverId) {
        throw new Error("Sender and receiver cannot be same");
    }

    // 🔐 Step 3: verify each token
    for (let token of proof.tokens) {
        const { signature, ...tokenData } = token;

        const isValid = verifyToken(tokenData, signature);

        if (!isValid) {
            throw new Error("Invalid token detected");
        }

        if (new Date(token.expiresAt) < new Date()) {
            throw new Error("Token expired");
        }
    }

    return true;
};