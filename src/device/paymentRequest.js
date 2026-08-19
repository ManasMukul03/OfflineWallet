import { v4 as uuidv4 } from "uuid";

// 📩 Create payment request
export const createPaymentRequest = (receiverId, amount) => {
    return {
        requestId: uuidv4(),
        receiverId,
        amount,
        timestamp: new Date().toISOString()
    };
};