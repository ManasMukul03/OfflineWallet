import mongoose from "mongoose";

const ledgerSchema = new mongoose.Schema({
    walletId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Wallet"
    },
    type: {
        type: String,
        enum: ["DEBIT", "CREDIT"]
    },
    amount: Number,
    referenceTxId: String
}, { timestamps: true });

export default mongoose.model("Ledger", ledgerSchema);