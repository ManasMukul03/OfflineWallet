import { v4 as uuidv4 } from "uuid";
import { signToken } from "./signToken.js";

export const generateTokens = (userId, amount) => {
    const denominations = [500, 200, 100, 50, 20, 10, 5].sort((a, b) => b - a);
    let remaining = amount;

    if (amount <= 0) {
        throw new Error("Invalid amount");
    }

    const tokens = [];

    for (let value of denominations) {
        while (remaining >= value) {
            const tokenData = {
                tokenId: uuidv4(),
                ownerUserId: userId,
                amount: value,
                expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
            };

            const signature = signToken(tokenData);

            tokens.push({
                ...tokenData,
                signature
            });

            remaining -= value;
        }
    }

    // 🔥 IMPORTANT CHECK
    if (remaining !== 0) {
        throw new Error("Cannot generate exact tokens for this amount");
    }

    return tokens;
};