import mongoose from "mongoose";

const ledgerEntrySchema = new mongoose.Schema({

    transactionId: {
        type: String,
        required: true,
        index: true
    },

    tokenId: {
        type: String,
        required: true
    },

    fromUser: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    toUser: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    amount: {
        type: Number,
        required: true
    },

    settledAt: {
        type: Date,
        default: Date.now
    }

}, { timestamps: true });

export default mongoose.model(
    "LedgerEntry",
    ledgerEntrySchema
);