import { reconcileTransactions as reconcileTransactionsService }
    from "../services/reconcile.service.js";

import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";

export const reconcileTransactions = asyncHandler(
    async (req, res) => {

        const results = await reconcileTransactionsService();

        res.json(
            new ApiResponse(
                200,
                "Reconciliation completed",
                { results }
            )
        );
    }
);
