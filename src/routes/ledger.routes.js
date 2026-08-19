import express from "express";

import {
    getTokenOwner,
    getTokenHistory,
    getUserSettlementHistory
}
    from "../controllers/ledger.controller.js";

import { protect } from "../middlewares/protect.js";

const router = express.Router();

//  Current owner
router.get(
    "/token/:tokenId/owner",
    protect,
    getTokenOwner
);


//  Token history
router.get(
    "/token/:tokenId/history",
    protect,
    getTokenHistory
);


//  User settlement history
router.get(
    "/my-history",
    protect,
    getUserSettlementHistory
);

export default router;