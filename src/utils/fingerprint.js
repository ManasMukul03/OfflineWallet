import crypto from "crypto";

export const getProofFingerprint = (proof) => {

    const canonicalData = {
        senderId: proof.senderId,
        receiverId: proof.receiverId,
        amount: Number(proof.amount),

        // sort prevents ordering attacks
        tokenIds: proof.tokens
            .map(t => t.tokenId)
            .sort()
    };

    return crypto
        .createHash("sha256")
        .update(JSON.stringify(canonicalData))
        .digest("hex");
};