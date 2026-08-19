import express from "express";
import { createTransferProof } from "../device/proof.js";
import { getDeviceTokens } from "../device/deviceWallet.js";

const router = express.Router();

router.get("/test-double-spend", (req, res) => {
    const senderId = "69f66f3e5398f4fd5a58c6ce";
    const receiverId = "69f672625398f4fd5a58c6e7";

    // 🔥 get SAME tokens from device wallet
    const tokens = [
        {
            "tokenId": "314a37bc-6665-49f6-ba90-bdc410af0f8b",
            "ownerUserId": "69f66f3e5398f4fd5a58c6ce",
            "amount": 500,
            "expiresAt": new Date("2026-05-05T21:35:54.057Z"),
            "signature": "dwwWBgyOKG3UM5LBf8k5YBnP6DGQFxFlUcmvRAK3myXGI6Hj933zQkIs3k6kZdPifQ3ujq7VvKijC+BNDH0JMG4kHmcoYE02ZV5J54ZEiXeM9lgk3n3fU4JR+l7umZVaxt6Q2K7mixF6iA6tX4KcX0+AQ5AcHO1xj+dLyL982B5zHJqZeRb6n1Y7dS/PiLgaZsNdGZFhlYL+qPsnzKcFHk5uobHk58s65HdTJKEtzWYHm7xHCLZbruTYE+kKOLqqeXkdbWwV5qa7mZLCZ4JsxU4QxjModRYspUMELRdDPfV1tqOsapPL8Po4yYS+T7enqDRwYrFOJt97RUPjPKp3iQ=="
        },
        {
            "tokenId": "7cbf81a7-68b7-4234-8354-9b3d570eeb61",
            "ownerUserId": "69f66f3e5398f4fd5a58c6ce",
            "amount": 500,
            "expiresAt": new Date("2026-05-05T21:35:54.065Z"),
            "signature": "EvA8lmtwm7zeaP0Vh6bCcoJShhg7mn6q7KKwdk9fWWyIAAX2w0qjASOQPDHMsnIrhd8oFIUdJou0CyF5eQJ8eTZwb/KS9xmmAR/DwucWoidmsTI6vmnbU6bQJemLk/FfGoq/GQnhUULlvip3QlFvgWhn0y1z4qUev8HX7LTzTWbbwckwUHbJMDloGhMoE0V8zLkOC8mLEgwtEhPEPQCg4ZNZsxTz/XGwlrZDUGgtsaMmRqPseV/ms3SCdVUM9i73fFQbUz1Sj5zGTPZizJY6qWCfCxtHq2/+A4un3FKBaFt1mfaGL/xh8LCN8e6YGhRnIeb+Ms7LfyYiy3bcYvxLfQ=="
        }
    ]

    const proof = createTransferProof(
        senderId,
        receiverId,
        tokens,
        1000,
        "double-spend-test-" + Date.now()
    );

    res.json(proof);
});

export default router;