import * as Crypto from "expo-crypto";

import { verifyTokenSignature } from "./verifyToken";

export type OfflineToken = {
    tokenId: string;
    ownerUserId: string;
    amount: number;
    expiresAt: string;
    signature: string;
};

export type PaymentRequest = {
    requestId: string;
    receiverId: string;
    receiverName?: string;
    amount: number;
    timestamp: string;
};

export type PaymentProof = {
    senderId: string;
    receiverId: string;
    amount: number;
    requestId: string;
    timestamp: string;
    tokens: OfflineToken[];
    signature: string;
};

//  A token past its expiry is worthless — the backend
//  rejects it in verifyTransfer, so we must too
export const isTokenExpired = (token: OfflineToken) =>
    new Date(token.expiresAt).getTime() <= Date.now();

//  QR capacity: each token costs ~286 bytes with ECDSA and a
//  QR tops out near 2953 bytes at error-correction level L.
//  Measured: 9 tokens = 2836 bytes (fits), 10 = 3121 (does not).
export const MAX_TOKENS_PER_PAYMENT = 9;

//  Exact-amount token selection (no change-making),
//  choosing the FEWEST tokens that add up exactly.
//  Returns null when the amount cannot be paid exactly.
export const selectExactTokens = (
    tokens: OfflineToken[],
    amount: number
): OfflineToken[] | null => {

    if (amount <= 0 || amount % 5 !== 0) {
        return null;
    }

    //  everything is a multiple of 5 — work in units of 5
    const target = amount / 5;

    const values = tokens.map(t => t.amount / 5);

    const INF = Number.MAX_SAFE_INTEGER;

    //  best[s] = fewest tokens that sum to s
    const best: number[] = new Array(target + 1).fill(INF);

    const fromToken: number[] = new Array(target + 1).fill(-1);

    const prevSum: number[] = new Array(target + 1).fill(-1);

    best[0] = 0;

    for (let i = 0; i < values.length; i++) {

        const v = values[i];

        if (!Number.isInteger(v) || v <= 0) continue;

        //  descending, so each token is used at most once
        for (let s = target; s >= v; s--) {

            if (
                best[s - v] !== INF &&
                best[s - v] + 1 < best[s]
            ) {
                best[s] = best[s - v] + 1;
                fromToken[s] = i;
                prevSum[s] = s - v;
            }
        }
    }

    if (best[target] === INF) {
        return null;
    }

    //  walk back to collect the chosen tokens
    const chosen: OfflineToken[] = [];

    let s = target;

    while (s > 0) {
        chosen.push(tokens[fromToken[s]]);
        s = prevSum[s];
    }

    return chosen;
};

//  Build the proof.
//  FIELD ORDER MATTERS: the backend re-hashes the proof
//  without its signature and compares. Same order in, same hash out.
export const buildProof = async (
    senderId: string,
    request: PaymentRequest,
    tokens: OfflineToken[]
): Promise<PaymentProof> => {

    const proofData = {
        senderId,
        receiverId: request.receiverId,
        amount: request.amount,
        requestId: request.requestId,
        timestamp: new Date().toISOString(),
        tokens
    };

    //  matches crypto.createHash("sha256")...digest("hex")
    const signature = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        JSON.stringify(proofData)
    );

    return { ...proofData, signature };
};

export type ProofCheck =
    | { ok: true }
    | { ok: false; reason: string };

//  Recompute the hash exactly as the backend does:
//  strip the signature, stringify the rest, SHA-256.
export const verifyProofSignature = async (
    proof: PaymentProof
): Promise<boolean> => {

    const { signature, ...proofData } = proof;

    const expected = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        JSON.stringify(proofData)
    );

    return expected === signature;
};

//  Every check the backend will run, run here first.
export const checkIncomingProof = async (
    proof: any,
    myUserId: string,
    knownRequestIds: string[]
): Promise<ProofCheck> => {

    if (
        !proof ||
        !proof.requestId ||
        !proof.senderId ||
        !proof.receiverId ||
        !proof.amount ||
        !Array.isArray(proof.tokens) ||
        proof.tokens.length === 0 ||
        !proof.signature
    ) {
        return { ok: false, reason: "That QR is not a payment" };
    }

    if (proof.receiverId !== myUserId) {
        return {
            ok: false,
            reason: "This payment was made out to someone else"
        };
    }

    if (proof.senderId === myUserId) {
        return {
            ok: false,
            reason: "Sender and receiver are the same account"
        };
    }

    if (knownRequestIds.includes(proof.requestId)) {
        return {
            ok: false,
            reason: "You have already received this payment"
        };
    }

    if (!(await verifyProofSignature(proof))) {
        return {
            ok: false,
            reason: "Payment has been tampered with"
        };
    }

    const total = proof.tokens.reduce(
        (sum: number, t: OfflineToken) => sum + t.amount,
        0
    );

    if (total !== proof.amount) {
        return {
            ok: false,
            reason: "Token total does not match the amount"
        };
    }

    for (const token of proof.tokens) {

        if (isTokenExpired(token)) {
            return {
                ok: false,
                reason: "One of the tokens has expired"
            };
        }

        if (!(await verifyTokenSignature(token))) {
            return {
                ok: false,
                reason: "Forged token detected"
            };
        }
    }

    return { ok: true };
};
