import crypto from "crypto";
import { loadKey } from "./loadKey.js";

const publicKey = loadKey(
    "PUBLIC_KEY",
    "src/config/keys/public.pem"
);

export const verifyToken = (data, signature) => {

    return crypto.verify(
        "sha256",
        Buffer.from(JSON.stringify(data)),
        {
            key: publicKey,
            dsaEncoding: "ieee-p1363"
        },
        Buffer.from(signature, "hex")
    );
};
