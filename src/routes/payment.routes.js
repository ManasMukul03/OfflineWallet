import express from "express";
import {
    createRequest,
    sendPayment,
    receivePayment
} from "../controllers/payment.controller.js";

import { protect } from "../middlewares/protect.js";

const router = express.Router();

router.post("/request", protect, createRequest);
router.post("/send", protect, sendPayment);
router.post("/receive", protect, receivePayment);

export default router;