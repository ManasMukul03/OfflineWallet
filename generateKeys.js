import { generateKeyPairSync } from "crypto";
import fs from "fs";
import path from "path";

//  ECDSA P-256 (prime256v1) — 64-byte signatures
const { publicKey, privateKey } = generateKeyPairSync("ec", {
    namedCurve: "prime256v1",
    publicKeyEncoding: {
        type: "spki",
        format: "pem"
    },
    privateKeyEncoding: {
        type: "pkcs8",
        format: "pem"
    }
});

//  write where signToken/verifyToken actually read from
const dir = path.join("src", "config", "keys");

fs.mkdirSync(dir, { recursive: true });

fs.writeFileSync(path.join(dir, "private.pem"), privateKey);
fs.writeFileSync(path.join(dir, "public.pem"), publicKey);

console.log("✅ ECDSA P-256 keys written to " + dir);
