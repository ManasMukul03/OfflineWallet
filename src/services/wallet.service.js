import mongoose from "mongoose";
import Wallet from "../models/wallet.model.js";
import Token from "../models/token.model.js";
import { generateTokens } from "../utils/generateTokens.js";
import TokenLedger from "../models/tokenLedger.model.js";
import ApiError from "../utils/ApiError.js";

export const reserveBalance = async (userId, amount) => {

    if (!Number.isInteger(amount) || amount <= 0) {
        throw new ApiError(
            400,
            "Amount must be a whole number greater than 0"
        );
    }

    //  tokens are minted from denominations down to 5, so any
    //  other amount cannot be broken into exact tokens
    if (amount % 5 !== 0) {
        throw new ApiError(400, "Amount must be a multiple of 5");
    }
        
        for (let i = 0; i < 3; i++) {
            const session = await mongoose.startSession();
            session.startTransaction();

            try {
                const wallet = await Wallet.findOne({ userId }).session(session);

                if (!wallet) throw new ApiError(404, "Wallet not found");

            if (wallet.availableBalance < amount) {
                throw new ApiError(400, "Insufficient balance");
            }

            wallet.availableBalance -= amount;
            wallet.reservedOfflineBalance += amount;

            await wallet.save({ session });

            const tokens = generateTokens(userId, amount);

            const total = tokens.reduce((sum, t) => sum + t.amount, 0);

            if (total !== amount) {
                throw new Error("Token mismatch error");
            }

            await Token.insertMany(tokens, { session });

                const ledgerEntries = tokens.map(token => ({
                    tokenId: token.tokenId,
                    currentOwner: userId,
                    originalOwner: userId,
                    amount: token.amount,
                    status: "ISSUED"
                }));

                await TokenLedger.insertMany(
                    ledgerEntries,
                    { session }
                );

            await session.commitTransaction();
           

            return tokens;

        } catch (err) {
            await session.abortTransaction();

            //  A rejected amount will never succeed on retry -
            //  only retry genuine write conflicts.
            if (err instanceof ApiError) throw err;

            if (i === 2) throw err;

        } finally {
            session.endSession(); // ✅ always runs
        }
    }
};
//  Read-only wallet summary for the dashboard.
export const getWalletSummary = async (userId) => {

    const wallet = await Wallet.findOne({ userId });

    if (!wallet) {
        throw new ApiError(404, "Wallet not found");
    }

    //  What the SERVER still considers live, unspent tokens.
    //  Should equal reservedOfflineBalance - a gap between the
    //  two means tokens were rejected or expired without the
    //  reservation being released.
    const issued = await TokenLedger.aggregate([
        {
            $match: {
                currentOwner: new mongoose.Types.ObjectId(userId),
                status: "ISSUED"
            }
        },
        {
            $group: {
                _id: null,
                count: { $sum: 1 },
                value: { $sum: "$amount" }
            }
        }
    ]);

    return {
        totalBalance: wallet.totalBalance,
        availableBalance: wallet.availableBalance,
        reservedOfflineBalance: wallet.reservedOfflineBalance,
        issuedTokens: {
            count: issued.length > 0 ? issued[0].count : 0,
            value: issued.length > 0 ? issued[0].value : 0
        }
    };
};
