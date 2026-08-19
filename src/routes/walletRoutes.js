import express from "express";
import {
    reserveBalance,
    getWallet
} from "../controllers/walletController.js";
import { protect } from "../middlewares/protect.js";

const router = express.Router();

router.get("/", protect, getWallet);
router.post("/reserve", protect, reserveBalance);

export default router;
