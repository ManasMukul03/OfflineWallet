import express from "express";
import cors from "cors";
import errorHandler from "./middlewares/error.middleware.js";

import userRoutes from "./routes/user.routes.js";
import walletRoutes from "./routes/walletRoutes.js";
import paymentRoutes from "./routes/payment.routes.js";
import syncRoutes from "./routes/sync.routes.js";
import reconciliationRoutes from "./routes/reconcile.routes.js";
import ledgerRoutes from "./routes/ledger.routes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("API Running");
});

//  Register routes
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/wallet", walletRoutes);
app.use("/api/v1/payment", paymentRoutes);
app.use("/api/v1", syncRoutes);
app.use("/api/v1", reconciliationRoutes);
app.use("/api/v1/ledger", ledgerRoutes);

//  Error handler MUST stay last - Express only forwards
//  errors to handlers registered AFTER the failing route.
app.use(errorHandler);

export default app;
