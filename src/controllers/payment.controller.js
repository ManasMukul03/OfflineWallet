import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import ApiError from "../utils/ApiError.js";

import {
    createRequestService,
    sendPaymentService,
    receivePaymentService
} from "../services/payment.service.js";

// 🟢 1. Create request
export const createRequest = asyncHandler(async (req, res) => {
    const { amount } = req.body;
    const receiverId = req.user.id;

    if (!amount || amount <= 0) {
        throw new ApiError(400, "Invalid amount");
    }

    const request = createRequestService(receiverId, amount);

    res.status(200).json(
        new ApiResponse(200, "Payment request created", request)
    );
});

// 🟢 2. Send payment
export const sendPayment = asyncHandler(async (req, res) => {
    const senderId = req.user.id;
    const { request } = req.body;

    if (!request || !request.amount) {
        throw new ApiError(400, "Invalid request");
    }


    const proof = sendPaymentService(senderId, request);

    res.status(200).json(
        new ApiResponse(200, "Payment prepared", proof)
    );
});

// 🟢 3. Receive payment
export const receivePayment = asyncHandler(async (req, res) => {
    const receiverId = req.user.id;
    const { proof } = req.body;

    if (!proof) {
        throw new ApiError(400, "Proof is required");
    }

    const result = receivePaymentService(receiverId, proof);

    res.status(200).json(
        new ApiResponse(200, "Payment successful", result)
    );
});