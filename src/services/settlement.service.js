import mongoose from "mongoose";

import Wallet from "../models/wallet.model.js";
import Token from "../models/token.model.js";
import TokenLedger from "../models/tokenLedger.model.js";
import LedgerEntry from "../models/ledgerEntry.model.js";

export const settleTransaction = async (tx) => {

    const session = await mongoose.startSession();

    session.startTransaction();

    try {

        const { proof } = tx;

        const {
            senderId,
            receiverId,
            tokens,
            requestId
        } = proof;

        //  1. Ownership validation
        for (const token of tokens) {

            const ledgerToken = await TokenLedger.findOne({
                tokenId: token.tokenId
            }).session(session);

            if (!ledgerToken) {
                throw new Error(
                    `Token not found in ledger: ${token.tokenId}`
                );
            }

            //  authoritative ownership validation
            if (
                ledgerToken.currentOwner.toString() !== senderId
            ) {
                throw new Error("INVALID_OWNER");
            }

            //  money for an expired token has been released
            //  back to the sender - it must never also be spent
            if (ledgerToken.status === "EXPIRED") {
                throw new Error("TOKEN_EXPIRED");
            }

            //  STEP 8 — Improved replay protection
            if (
                [
                    "SPENT",
                    "PENDING_SETTLEMENT"
                ].includes(ledgerToken.status)
            ) {
                throw new Error("TOKEN_ALREADY_USED");
            }

            //  STEP 7 — Temporary settlement lock
            await TokenLedger.updateOne(
                {
                    tokenId: token.tokenId
                },
                {
                    status: "PENDING_SETTLEMENT"
                },
                { session }
            );
        }

        //  2. Load wallets
        const senderWallet = await Wallet.findOne({
            userId: senderId
        }).session(session);

        const receiverWallet = await Wallet.findOne({
            userId: receiverId
        }).session(session);

        if (!senderWallet || !receiverWallet) {
            throw new Error("Wallet not found");
        }

        //  3. Calculate amount
        const totalAmount = tokens.reduce(
            (sum, token) => sum + token.amount,
            0
        );

        //  the proof must not claim more than its tokens are worth
        if (totalAmount !== proof.amount) {
            throw new Error("AMOUNT_MISMATCH");
        }

        //  4. Finalise sender: the money was reserved at reserve
        //     time, now it actually leaves the wallet
        senderWallet.reservedOfflineBalance -= totalAmount;
        senderWallet.totalBalance -= totalAmount;

        //  5. Credit receiver
        receiverWallet.availableBalance += totalAmount;
        receiverWallet.totalBalance += totalAmount;

        await senderWallet.save({ session });
        await receiverWallet.save({ session });

        //  6. Final ownership transfer
        for (const token of tokens) {

            //  Update authoritative ledger
            await TokenLedger.updateOne(
                {
                    tokenId: token.tokenId
                },
                {
                    //  One-shot model: the token is consumed.
                    //  currentOwner records who redeemed it,
                    //  status says it is finished.
                    currentOwner: receiverId,
                    status: "SPENT",
                    lastTransactionId: requestId,
                    settledAt: new Date()
                },
                { session }
            );

            //  Update token document
            await Token.updateOne(
                {
                    tokenId: token.tokenId
                },
                {
                    ownerUserId: receiverId,
                    status: "SPENT"
                },
                { session }
            );

            //  Immutable financial history
            await LedgerEntry.create([
                {
                    transactionId: requestId,
                    tokenId: token.tokenId,
                    fromUser: senderId,
                    toUser: receiverId,
                    amount: token.amount,
                    settledAt: new Date()
                }
            ], { session });
        }

        //  7. Mark offline transaction settled
        tx.status = "SETTLED";
        tx.settledAt = new Date();

        await tx.save({ session });

        //  8. Commit everything atomically
        await session.commitTransaction();

        return true;

    } catch (err) {

        //  rollback everything
        await session.abortTransaction();

        throw err;

    } finally {

        session.endSession();
    }
};