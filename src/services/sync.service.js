import OfflineTransaction from "../models/OfflineTransaction.js";
import { getProofFingerprint } from "../utils/fingerprint.js";
import { processTransaction } from "./reconcile.service.js";
import ApiError from "../utils/ApiError.js";

//  Upload offline proofs, settle them, and report the
//  outcome of each one back to the device.
export const syncTransactionsService = async (
    transactions,
    userId
) => {

    if (!Array.isArray(transactions)) {
        throw new ApiError(400, "transactions must be an array");
    }

    const results = [];

    //  shared across this batch so the same token cannot
    //  be spent twice within a single sync call
    const usedTokens = new Set();

    for (const proof of transactions) {

        const requestId = proof && proof.requestId;

        if (!requestId) {

            results.push({
                requestId: null,
                status: "REJECTED",
                reason: "MISSING_REQUEST_ID"
            });

            continue;
        }

        //  you may only settle payments made out to you
        if (String(proof.receiverId) !== String(userId)) {

            results.push({
                requestId,
                status: "REJECTED",
                reason: "NOT_YOUR_PAYMENT"
            });

            continue;
        }

        const fingerprint = getProofFingerprint(proof);

        const existing = await OfflineTransaction.findOne({
            requestId
        });

        if (existing) {

            //  same id, different content = conflict
            if (existing.fingerprint !== fingerprint) {

                existing.status = "CONFLICT";
                existing.conflictReason = "DATA_MISMATCH";

                await existing.save();

                results.push({
                    requestId,
                    status: "CONFLICT",
                    reason: "DATA_MISMATCH"
                });

                continue;
            }

            //  already finished — nothing more to do
            if (existing.status === "SETTLED") {

                results.push({
                    requestId,
                    status: "DUPLICATE"
                });

                continue;
            }

            if (existing.status === "REJECTED") {

                results.push({
                    requestId,
                    status: "REJECTED",
                    reason: existing.conflictReason
                });

                continue;
            }

            results.push({
                requestId,
                ...(await processTransaction(existing, usedTokens))
            });

            continue;
        }

        const doc = await OfflineTransaction.create({
            requestId,
            fingerprint,
            proof
        });

        results.push({
            requestId,
            ...(await processTransaction(doc, usedTokens))
        });
    }

    return results;
};
