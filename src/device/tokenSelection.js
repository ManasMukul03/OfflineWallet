import { getDeviceTokens } from "./deviceWallet.js";

import ApiError from "../utils/ApiError.js";

export const selectTokensForAmount = (userId, amount) => {
    const tokens = getDeviceTokens(userId);

    if (!tokens || tokens.length === 0) {
        throw new ApiError(400, "Not enough tokens to cover amount");
    }

    // 🔥 sort descending (big → small)
    const sorted = [...tokens].sort((a, b) => b.amount - a.amount);

    let selected = [];
    let total = 0;

    // 🟢 Step 1: Try exact match greedily
    for (let token of sorted) {
        if (total + token.amount <= amount) {
            selected.push(token);
            total += token.amount;
        }
    }

    // ✅ Exact match
    if (total === amount) {
        return selected;
    }

    // 🔴 Step 2: fallback → find smallest extra token
    let extraToken = null;

    for (let token of sorted) {
        if (!selected.includes(token) && total + token.amount > amount) {
            if (!extraToken || token.amount < extraToken.amount) {
                extraToken = token;
            }
        }
    }

    if (extraToken) {
        selected.push(extraToken);
        total += extraToken.amount;
        return selected;
    }

    //  If still not enough
    throw new ApiError(400,"Not enough tokens to cover amount");
};