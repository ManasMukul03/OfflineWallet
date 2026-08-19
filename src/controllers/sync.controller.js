import { syncTransactionsService } from "../services/sync.service.js";
import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";

export const syncTransactions = asyncHandler(async (req, res) => {

    const { transactions } = req.body;

    const results = await syncTransactionsService(
        transactions,
        req.user.id
    );

    return res.json(
        new ApiResponse(200, "Sync complete", { results })
    );
});
