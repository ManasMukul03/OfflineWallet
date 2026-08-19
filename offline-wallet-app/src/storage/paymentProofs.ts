import AsyncStorage from
    "@react-native-async-storage/async-storage";

export type ProofStatus =
    | "PENDING"
    | "SETTLED"
    | "REJECTED"
    | "CONFLICT"
    | "DUPLICATE";

export type StoredProof = {
    proof: any;
    status: ProofStatus;
    receivedAt: string;
    reason?: string;
};

const INCOMING = "incomingProofs";
const OUTGOING = "outgoingProofs";

export const getIncomingProofs =
    async (): Promise<StoredProof[]> => {

        const raw = await AsyncStorage.getItem(INCOMING);

        return raw ? JSON.parse(raw) : [];
    };

export const addIncomingProof =
    async (proof: any) => {

        const existing = await getIncomingProofs();

        existing.push({
            proof,
            status: "PENDING",
            receivedAt: new Date().toISOString()
        });

        await AsyncStorage.setItem(
            INCOMING,
            JSON.stringify(existing)
        );
    };

//  requestIds we already hold — duplicate detection
export const getKnownRequestIds =
    async (): Promise<string[]> => {

        const stored = await getIncomingProofs();

        return stored.map(s => s.proof.requestId);
    };

//  used by sync in Part 6
export const updateProofStatus =
    async (
        requestId: string,
        status: ProofStatus,
        reason?: string
    ) => {

        const stored = await getIncomingProofs();

        const next = stored.map(s =>
            s.proof.requestId === requestId
                ? { ...s, status, reason }
                : s
        );

        await AsyncStorage.setItem(
            INCOMING,
            JSON.stringify(next)
        );
    };

//  outgoing: sender-side record only
export const getOutgoingProofs =
    async (): Promise<any[]> => {

        const raw = await AsyncStorage.getItem(OUTGOING);

        return raw ? JSON.parse(raw) : [];
    };

export const saveOutgoingProof =
    async (proof: any) => {

        const existing = await getOutgoingProofs();

        existing.push(proof);

        await AsyncStorage.setItem(
            OUTGOING,
            JSON.stringify(existing)
        );
    };
