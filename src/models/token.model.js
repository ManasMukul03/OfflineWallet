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
        enum: ["ISSUED", "SPENT"],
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

export default mongoose.model("Token", tokenSchema);