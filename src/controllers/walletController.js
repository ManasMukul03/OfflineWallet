import * as walletService from "../services/wallet.service.js";
import { loadTokensToDevice } from "../device/deviceWallet.js";

import { getDeviceTokens } from "../device/deviceWallet.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";

export const reserveBalance = async (req, res, next) => {
    try {
        const { amount } = req.body;
        const userId = req.user.id;

        const tokens = await walletService.reserveBalance(userId, amount);

        loadTokensToDevice(userId, tokens);
        console.log("Device wallet:", getDeviceTokens(userId));

        
        return res.json({
            message: "Tokens generated",
            tokens
        });

    } catch (err) {
        next(err); // send to global error handler
    }
};



export const getWallet = asyncHandler(async (req, res) => {

    const summary =
        await walletService.getWalletSummary(req.user.id);

    return res.json(
        new ApiResponse(200, "Wallet summary", summary)
    );
});
