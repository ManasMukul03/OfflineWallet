import crypto from "crypto";
import fs from "fs";
import path from "path";

const privateKey = fs.readFileSync(
    path.join("src/config/keys/private.pem"),
    "utf8"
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
