import TokenLedger from "../models/tokenLedger.model.js";
import LedgerEntry from "../models/ledgerEntry.model.js";
import ApiError from "../utils/ApiError.js";


//  Get current token owner
export const getTokenOwnerService = async (tokenId) => {

    const token = await TokenLedger.findOne({
        tokenId
    }).populate(
        "currentOwner",
        "name email"
    );

    if (!token) {
        throw new ApiError(404, "Token not found");
    }

    return token;
};


//  Get token transaction history
export const getTokenHistoryService = async (tokenId) => {

    const history = await LedgerEntry.find({
        tokenId
    })
        .sort({ createdAt: -1 });

    return history;
};


//  Get user settlement history, grouped into transactions
export const getUserSettlementHistoryService =
    async (userId) => {

        const entries = await LedgerEntry.find({
            $or: [
                { fromUser: userId },
                { toUser: userId }
            ]
        })
            .populate("fromUser", "name email")
            .populate("toUser", "name email")
            .sort({ settledAt: -1 })
            .limit(500);

        //  One LedgerEntry is written PER TOKEN, so a single
        //  payment shows up as several rows. Group them back
        //  into one entry per transaction.
        const byTransaction = new Map();

        for (const e of entries) {

            const existing =
                byTransaction.get(e.transactionId);

            if (existing) {
                existing.amount += e.amount;
                existing.tokenCount += 1;
                continue;
            }

            const isSender =
                String(e.fromUser?._id) === String(userId);

            const other = isSender ? e.toUser : e.fromUser;

            byTransaction.set(e.transactionId, {
                transactionId: e.transactionId,
                direction: isSender ? "SENT" : "RECEIVED",
                amount: e.amount,
                tokenCount: 1,
                counterparty: {
                    name: other?.name || "Unknown",
                    email: other?.email || ""
                },
                settledAt: e.settledAt
            });
        }

        return Array.from(byTransaction.values());
    };
