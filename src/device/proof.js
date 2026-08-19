import crypto from "crypto";

export const createTransferProof = (
    senderId,
    receiverId,
    tokens,
    amount,
    requestId   
) => {
    const proofData = {
        senderId,
        receiverId,
        tokens,
        amount,
        requestId,   
        timestamp: new Date()
    };

    const signature = crypto
        .createHash("sha256")
        .update(JSON.stringify(proofData))
        .digest("hex");

    return {
        ...proofData,
        signature
    };
};