import { p256 } from "@noble/curves/nist.js";

import * as Crypto from "expo-crypto";

//  Server public key: raw uncompressed EC point (65 bytes)
//  from src/config/keys/public.pem
const PUBLIC_KEY_HEX =
    "04e1e0e122261975e2323dfb1c5040fe7cccfa7f032790e87f7c29c8653ec2610c" +
    "9d93438b411c29f47681829c62194c194d0bf6cff75883d032204eff2bb025b8";

const hexToBytes = (hex: string): Uint8Array => {

    const bytes = new Uint8Array(hex.length / 2);

    for (let i = 0; i < bytes.length; i++) {
        bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
    }

    return bytes;
};

export const verifyTokenSignature =
    async (token: any): Promise<boolean> => {

        try {

            //  EXACT payload the backend signed — key order matters
            const payload = JSON.stringify({
                tokenId: token.tokenId,
                ownerUserId: token.ownerUserId,
                amount: token.amount,
                expiresAt: token.expiresAt
            });

            //  SHA-256 digest (expo-crypto returns lowercase hex,
            //  same bytes as Node's createHash("sha256"))
            const hashHex = await Crypto.digestStringAsync(
                Crypto.CryptoDigestAlgorithm.SHA256,
                payload
            );

            //  prehash:false — we already hashed it.
            //  lowS:false    — Node does not normalise S,
            //                  and malleability is harmless here.
            return p256.verify(
                hexToBytes(token.signature),
                hexToBytes(hashHex),
                hexToBytes(PUBLIC_KEY_HEX),
                { prehash: false, lowS: false }
            );

        } catch (error) {

            console.log("VERIFY ERROR:", error);

            return false;
        }
    };
