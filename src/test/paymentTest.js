import { createPaymentRequest } from "../device/paymentRequest.js";
import { loadTokensToDevice, removeTokensFromDevice, addTokensToDevice, getDeviceTokens } from "../device/deviceWallet.js";
import { selectTokensForAmount } from "../device/tokenSelection.js";
import { generateTokens } from "../utils/generateTokens.js";
import { createTransferProof } from "../device/proof.js";
import { verifyTransfer } from "../device/verifyTransfer.js";

// 🔥 Step 1: simulate tokens
const userId = "userA";

const tokens = generateTokens(userId, 1000);
console.log("Generated Tokens:", tokens);

// load into device
loadTokensToDevice(userId, tokens);

// 🔥 Step 2: create request
const request = createPaymentRequest("userB", 1000);
console.log("Payment Request:", request);

// 🔥 Step 3: select tokens
const selected = selectTokensForAmount(userId, request.amount);
console.log("Selected Tokens:", selected);

// 🔥 Step 4: create proof
const proof = createTransferProof(userId, "userB", selected);
console.log("Transfer Proof:", proof);

// 🔥 Step 5: verify
const isValid = verifyTransfer(proof);
console.log("Is transfer valid?", isValid);

// 🔥 Step 6: complete transfer
if (isValid) {
    const tokenIds = selected.map(t => t.tokenId);

    // remove from sender
    removeTokensFromDevice(userId, tokenIds);

    // add to receiver
    addTokensToDevice("userB", selected);

    console.log("Transfer completed ✅");

    console.log("Sender Wallet:", getDeviceTokens(userId));
    console.log("Receiver Wallet:", getDeviceTokens("userB"));
}