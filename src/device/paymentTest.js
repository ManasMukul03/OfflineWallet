import { createPaymentRequest } from "../device/paymentRequest.js";

const request = createPaymentRequest("userB", 1000);

console.log("Payment Request:", request);