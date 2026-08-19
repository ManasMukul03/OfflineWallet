import mongoose from "mongoose";

const tokenLedgerSchema = new mongoose.Schema({

    tokenId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },

    currentOwner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    originalOwner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    amount: {
        type: Number,
        required: true
    },

    status: {
        type: String,
        enum: [
            "ISSUED",
            "PENDING_SETTLEMENT",
            "SETTLED",
            "SPENT",
            "REJECTED",
            "EXPIRED"
        ],
        default: "ISSUED"
    },

    lastTransactionId: {
        type: String,
        default: null
    },

    settledAt: {
        type: Date,
        default: null
    }

}, { timestamps: true });

export default mongoose.model(
    "TokenLedger",
    tokenLedgerSchema
);