import express from "express";
import { syncTransactions } from "../controllers/sync.controller.js";
import { protect } from "../middlewares/protect.js";

const router = express.Router();

router.post("/sync", protect, syncTransactions);

export default router;