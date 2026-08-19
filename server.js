import app from "./src/app.js";
import mongoose from "mongoose";
import dotenv from "dotenv";
import { reconcileTransactions }
    from "./src/services/reconcile.service.js";
import { expireTokens }
    from "./src/services/expiry.service.js";


dotenv.config({ path: "./.env" });

const PORT = process.env.PORT || 5000;

//  How often the crash-recovery sweep runs.
const RECONCILE_INTERVAL_MS = 5 * 60 * 1000;

//  Normal payments settle inline during /sync. This sweep
//  exists for transactions left unfinished by a crash or
//  restart, so recovery never depends on someone noticing.
const startReconcileJob = () => {

    setInterval(async () => {

        try {

            const results = await reconcileTransactions();

            if (results.length > 0) {

                console.log(
                    "Auto-reconcile processed:",
                    results
                );
            }

            //  return money whose tokens died unspent
            const expired = await expireTokens();

            if (expired.length > 0) {

                console.log(
                    "Expired tokens released:",
                    expired
                );
            }

        } catch (err) {

            console.error(
                "Auto-reconcile failed:",
                err.message
            );
        }

    }, RECONCILE_INTERVAL_MS);

    console.log(
        `Auto-reconcile every ${RECONCILE_INTERVAL_MS / 1000}s`
    );
};


mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB Connected");
        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
        startReconcileJob();
    })
    .catch(err => console.log(err));
