import { createPaymentRequest } from "../device/paymentRequest.js";
import { selectTokensForAmount } from "../device/tokenSelection.js";
import { createTransferProof } from "../device/proof.js";
import { verifyTransfer } from "../device/verifyTransfer.js";
import {
    removeTokensFromDevice,
    addTokensToDevice,
    getDeviceTokens
} from "../device/deviceWallet.js";
import { generateTokens } from "../utils/generateTokens.js";
import ApiError from "../utils/ApiError.js";
import { addPendingTransaction } from "../device/syncStore.js";

import { getPendingTransactions } from "../device/syncStore.js";


// 🟢 1. Create request (receiver)
export const createRequestService = (receiverId, amount) => {
    return createPaymentRequest(receiverId, amount);
};

// 🟢 2. Send payment (sender)
export const sendPaymentService = (senderId, request) => {

    if (!request || !request.amount) {
        throw new ApiError(400, "Invalid request: amount missing");
    }

    const selectedTokens = selectTokensForAmount(senderId, request.amount);

    const proof = createTransferProof(
        senderId,
        request.receiverId,
        selectedTokens,
        request.amount,
        request.requestId   // 🔥 PASS THIS
    );

    addPendingTransaction(proof);

    console.log("📤 Sending payment");
    console.log("Request:", request);
    console.log("Selected tokens:", selectedTokens);
    console.log("Proof created:", proof);

    return proof;
};
// 🟢 3. Receive payment (receiver)
export const receivePaymentService = (receiverId, proof) => {

    console.log("📥 Receiving payment");
    console.log("Proof received:", proof);

    // 🔐 Step 1: verify
    verifyTransfer(proof);

    const senderId = proof.senderId;

    // 💰 Step 2: calculate totals
    const totalPaid = proof.tokens.reduce((sum, t) => sum + t.amount, 0);
    const amountRequired = proof.amount;

    if (totalPaid < amountRequired) {
        throw new ApiError(400, "Insufficient payment");
    }

    addPendingTransaction(proof);
    console.log(JSON.stringify(getPendingTransactions(), null, 2));

    const change = totalPaid - amountRequired;

    console.log("Total paid:", totalPaid);
    console.log("Amount required:", amountRequired);
    console.log("Change:", change);

    // 🔥 Step 3: remove tokens from sender
    const tokenIds = proof.tokens.map(t => t.tokenId);
    removeTokensFromDevice(senderId, tokenIds);

    // 🔥 Step 4: add all tokens to receiver first
    addTokensToDevice(receiverId, proof.tokens);

    let changeTokens = [];

    // 🔥 Step 5: handle change
    if (change > 0) {
        changeTokens = generateTokens(senderId, change);

        const changeIds = changeTokens.map(t => t.tokenId);

       

        // give to sender
        addTokensToDevice(senderId, changeTokens);
    }

    console.log("Change tokens:", changeTokens);
    console.log("Sender wallet:", getDeviceTokens(senderId));
    console.log("Receiver wallet:", getDeviceTokens(receiverId));

    return {
        paid: amountRequired,
        changeReturned: change,
        changeTokens,
        senderWallet: getDeviceTokens(senderId),
        receiverWallet: getDeviceTokens(receiverId)
    };
};