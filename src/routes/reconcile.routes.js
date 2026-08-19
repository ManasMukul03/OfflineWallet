import express from "express";

import { reconcileTransactions }
    from "../controllers/reconcile.controller.js";

import { protect } from "../middlewares/protect.js";
import { requireAdmin } from "../middlewares/requireAdmin.js";

const router = express.Router();

//  System-wide settlement sweep - admin only.
//  Ordinary users settle their own payments via /sync.
router.post(
    "/reconcile",
    protect,
    requireAdmin,
    reconcileTransactions
);

export default router;
