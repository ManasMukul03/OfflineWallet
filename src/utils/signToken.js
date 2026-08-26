import crypto from "crypto";
import { loadKey } from "./loadKey.js";

const privateKey = loadKey(
    "PRIVATE_KEY",
    "src/config/keys/private.pem"
);

export const signToken = (data) => {

    const stringData = JSON.stringify(data);

    //  ieee-p1363 → raw r||s (64 bytes), not DER (~72, variable)
    const signature = crypto.sign(
        "sha256",
        Buffer.from(stringData),
        {
            key: privateKey,
            dsaEncoding: "ieee-p1363"
        }
    );

    return signature.toString("hex");
};
