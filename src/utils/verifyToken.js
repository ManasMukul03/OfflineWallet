import crypto from "crypto";
import fs from "fs";
import path from "path";

const publicKey = fs.readFileSync(
    path.join("src/config/keys/public.pem"),
    "utf8"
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
