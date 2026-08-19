import mongoose from "mongoose";
export const offlineTransactionSchema = new mongoose.Schema({

    requestId: {
        type: String,
        required: true,
        unique: true
    },

    fingerprint: {
        type: String,
        index: true
    },

    proof: Object,

    status: {
        type: String,
        enum: [
            "PENDING",
            "PROCESSING",
            "SETTLED",
            "REJECTED",
            "CONFLICT"
        ],
        default: "PENDING"
    },

    conflictReason: {
        type: String,
        default: null
    },

    settledAt: Date

}, { timestamps: true });


export default mongoose.model(
    "OfflineTransaction",
    offlineTransactionSchema
);