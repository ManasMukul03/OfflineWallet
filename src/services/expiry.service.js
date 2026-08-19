import mongoose from "mongoose";
import Wallet from "../models/wallet.model.js";
import Token from "../models/token.model.js";
import TokenLedger from "../models/tokenLedger.model.js";

//  Tokens die 24h after they are issued. If nothing consumed
//  them, the money they represent must go back from reserved
//  to available - otherwise it is stuck forever.
export const expireTokens = async () => {

    const now = new Date();

    const expired = await Token.find({
        expiresAt: { $lt: now },
        status: "ISSUED"
    }).select("tokenId ownerUserId").lean();

    if (expired.length === 0) return [];

    const byOwner = new Map();

    for (const t of expired) {

        const key = String(t.ownerUserId);

        if (!byOwner.has(key)) byOwner.set(key, []);

        byOwner.get(key).push(t.tokenId);
    }

    const results = [];

    for (const [userId, tokenIds] of byOwner) {

        const session = await mongoose.startSession();
        session.startTransaction();

        try {

            //  Re-read INSIDE the transaction and only touch tokens
            //  that are still ISSUED. A settlement that just landed
            //  wins, and the same money can never be released twice.
            const live = await TokenLedger.find({
                tokenId: { $in: tokenIds },
                currentOwner: userId,
                status: "ISSUED"
            }).session(session);

            if (live.length === 0) {
                await session.abortTransaction();
                continue;
            }

            const ids = live.map(t => t.tokenId);

            const value = live.reduce(
                (sum, t) => sum + t.amount,
                0
            );

            await TokenLedger.updateMany(
                { tokenId: { $in: ids }, status: "ISSUED" },
                { status: "EXPIRED" },
                { session }
            );

            await Token.updateMany(
                { tokenId: { $in: ids } },
                { status: "EXPIRED" },
                { session }
            );

            const wallet = await Wallet.findOne({
                userId
            }).session(session);

            if (!wallet) {
                throw new Error("Wallet not found: " + userId);
            }

            //  never let the reservation go negative
            const release = Math.min(
                value,
                wallet.reservedOfflineBalance
            );

            wallet.reservedOfflineBalance -= release;
            wallet.availableBalance += release;

            await wallet.save({ session });

            await session.commitTransaction();

            results.push({
                userId,
                tokens: ids.length,
                released: release
            });

        } catch (err) {

            await session.abortTransaction();

            console.error(
                "Token expiry failed for",
                userId,
                err.message
            );

        } finally {
            session.endSession();
        }
    }

    return results;
};
