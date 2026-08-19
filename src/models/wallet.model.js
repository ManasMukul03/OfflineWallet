import mongoose from "mongoose";

const walletSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    totalBalance: {
        type: Number,
        default: 0
    },
    availableBalance: {
        type: Number,
        default: 0
    },
    reservedOfflineBalance: {
        type: Number,
        default: 0
    }
}, { timestamps: true });

export default mongoose.model("Wallet", walletSchema);