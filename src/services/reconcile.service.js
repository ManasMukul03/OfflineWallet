import OfflineTransaction from "../models/OfflineTransaction.js";
import { verifyTransfer } from "../device/verifyTransfer.js";
import { settleTransaction }
    from "./settlement.service.js";

//  Validate + settle ONE transaction.
//  Used by both the batch reconciler and the sync endpoint,
//  so there is only one settlement path in the system.
export const processTransaction = async (
    tx,
    usedTokens = new Set()
) => {

    try {

        tx.status = "PROCESSING";
        await tx.save();

        const isValid = await validateTransaction(
            tx,
            usedTokens
        );

        if (!isValid) {

            tx.status = "REJECTED";
            await tx.save();

            return {
                status: "REJECTED",
                reason: tx.conflictReason
            };
        }

        await settleTransaction(tx);

        await tx.save();

        return { status: "SETTLED" };

    } catch (err) {

        console.error("Settlement error:", err.message);

        tx.status = "REJECTED";
        tx.conflictReason =
            err.message || "SETTLEMENT_ERROR";

        await tx.save();

        return {
            status: "REJECTED",
            reason: tx.conflictReason
        };
    }
};

//  How long a PROCESSING transaction may sit untouched
//  before we assume the request that owned it died.
const STUCK_MS = 5 * 60 * 1000;

//  Batch sweep: settle everything still pending
export const reconcileTransactions = async () => {

    //  A crash can leave a transaction stuck at PROCESSING.
    //  Anything untouched for STUCK_MS is treated as abandoned
    //  and retried. Re-running is safe: the double-spend check
    //  below rejects anything already settled.
    const stuckCutoff = new Date(Date.now() - STUCK_MS);

    const pendingTxs = await OfflineTransaction.find({
        $or: [
            { status: "PENDING" },
            {
                status: "PROCESSING",
                $or: [
                    { updatedAt: { $lt: stuckCutoff } },
                    { updatedAt: { $exists: false } }
                ]
            }
        ]
    });

    //  deterministic ordering
    pendingTxs.sort(
        (a, b) =>
            new Date(a.proof.timestamp) -
            new Date(b.proof.timestamp)
    );

    //  in-memory spent token registry for this batch
    const usedTokens = new Set();

    const results = [];

    for (const tx of pendingTxs) {

        const result = await processTransaction(
            tx,
            usedTokens
        );

        results.push({
            requestId: tx.requestId,
            ...result
        });
    }

    return results;
};

const validateTransaction = async (
    tx,
    usedTokens
) => {

    const { proof } = tx;

    //  basic validation
    if (
        !proof ||
        !proof.tokens ||
        proof.tokens.length === 0
    ) {

        tx.conflictReason = "INVALID_PROOF";

        return false;
    }

    const tokenIds = proof.tokens.map(
        t => t.tokenId
    );

    //  in-memory double-spend detection
    const alreadyUsedInBatch = tokenIds.some(
        id => usedTokens.has(id)
    );

    if (alreadyUsedInBatch) {

        tx.conflictReason = "DOUBLE_SPEND";

        return false;
    }

    //  DB-level double-spend check
    const alreadyUsedInDB =
        await OfflineTransaction.findOne({

            status: "SETTLED",

            "proof.tokens.tokenId": {
                $in: tokenIds
            }
        });

    if (alreadyUsedInDB) {

        tx.conflictReason = "DOUBLE_SPEND";

        return false;
    }

    //  signature + expiry verification
    try {

        verifyTransfer(proof);

    } catch {

        tx.conflictReason = "INVALID_SIGNATURE";

        return false;
    }

    //  reserve tokens for the rest of this batch
    tokenIds.forEach(id => usedTokens.add(id));

    return true;
};
