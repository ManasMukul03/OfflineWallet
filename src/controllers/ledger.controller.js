import {
    getTokenOwnerService,
    getTokenHistoryService,
    getUserSettlementHistoryService
}
    from "../services/ledger.service.js";

import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";


//  Get current owner
export const getTokenOwner = asyncHandler(
    async (req, res) => {

        const { tokenId } = req.params;

        const result =
            await getTokenOwnerService(tokenId);

        return res.json(
            new ApiResponse(200, "Token owner", result)
        );
    }
);


//  Get token history
export const getTokenHistory = asyncHandler(
    async (req, res) => {

        const { tokenId } = req.params;

        const result =
            await getTokenHistoryService(tokenId);

        return res.json(
            new ApiResponse(200, "Token history", result)
        );
    }
);


//  Get user settlement history
export const getUserSettlementHistory = asyncHandler(
    async (req, res) => {

        const result =
            await getUserSettlementHistoryService(
                req.user._id
            );

        return res.json(
            new ApiResponse(200, "Settlement history", result)
        );
    }
);
