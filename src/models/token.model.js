// models/Token.js
import mongoose from "mongoose";

const tokenSchema = new mongoose.Schema({
    tokenId: {
        type: String,
        required: true,
        unique: true
    },
    ownerUserId: {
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
    expiresAt: {
        type: Date,
        required: true
    },
    signature: {
        type: String,
        required: true
    }
}, { timestamps: true });

tokenSchema.index({ ownerUserId: 1, status: 1 });

export default mongoose.model("Token", tokenSchema);