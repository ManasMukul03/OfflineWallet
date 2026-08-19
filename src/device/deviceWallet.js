

// Simulated device storage (per user)
const deviceWallets = {};

// 📥 Load tokens into device
export const loadTokensToDevice = (userId, tokens) => {
    if (!deviceWallets[userId]) {
        deviceWallets[userId] = {
            tokens: []
        };
    }

    deviceWallets[userId].tokens.push(...tokens);
};

// 📤 Get tokens from device
export const getDeviceTokens = (userId) => {
    return deviceWallets[userId]?.tokens || [];
};

// ❌ Remove tokens from device (used after transfer)
export const removeTokensFromDevice = (userId, tokenIds) => {
    if (!deviceWallets[userId]) return;

    deviceWallets[userId].tokens = deviceWallets[userId].tokens.filter(
        token => !tokenIds.includes(token.tokenId)
    );
};

// ➕ Add tokens to receiver device
export const addTokensToDevice = (userId, tokens) => {
    if (!deviceWallets[userId]) {
        deviceWallets[userId] = {
            tokens: []
        };
    }

    deviceWallets[userId].tokens.push(...tokens);
};