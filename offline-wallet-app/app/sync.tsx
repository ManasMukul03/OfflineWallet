import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    ActivityIndicator
} from "react-native";

import { useEffect, useState } from "react";

import API from "../src/services/api";

import {
    getIncomingProofs,
    updateProofStatus,
    StoredProof,
    ProofStatus
} from "../src/storage/paymentProofs";

export default function SyncScreen() {

    const [stored, setStored] =
        useState<StoredProof[]>([]);

    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {

        load();

    }, []);

    const load = async () => {

        setStored(await getIncomingProofs());
    };

    const pending = stored.filter(
        s => s.status === "PENDING"
    );

    const pendingTotal = pending.reduce(
        (sum, s) => sum + s.proof.amount,
        0
    );

    const handleSync = async () => {

        if (pending.length === 0) {
            setMessage("Nothing to sync");
            return;
        }

        setBusy(true);
        setError("");
        setMessage("");

        try {

            const response = await API.post(
                "/sync",
                {
                    transactions: pending.map(p => p.proof)
                }
            );

            const results =
                response.data?.data?.results || [];

            let settled = 0;
            let failed = 0;

            //  update each proof with what the server decided.
            //  NOTHING is deleted — a rejected payment must stay
            //  visible with its reason.
            for (const r of results) {

                const status = r.status as ProofStatus;

                await updateProofStatus(
                    r.requestId,
                    status,
                    r.reason
                );

                if (status === "SETTLED" || status === "DUPLICATE") {
                    settled++;
                } else {
                    failed++;
                }
            }

            setMessage(
                settled + " settled, " + failed + " failed"
            );

            load();

        } catch (err: any) {

            //  no response = offline. Keep every proof.
            if (!err.response) {

                setError(
                    "You are offline. Your payments are safe " +
                    "and will sync when you are back online."
                );

            } else {

                setError(
                    err.response.data?.message ||
                    "Sync failed. Your payments are unchanged."
                );
            }

        } finally {

            setBusy(false);
        }
    };

    const colorFor = (status: ProofStatus) =>
        status === "SETTLED"
            ? styles.settled
            : status === "PENDING"
                ? styles.pendingText
                : styles.failed;

    return (

        <View style={styles.container}>

            <Text style={styles.title}>
                Sync Payments
            </Text>

            <Text style={styles.amount}>
                ₹ {pendingTotal}
            </Text>

            <Text style={styles.subtitle}>
                {pending.length} payment(s) waiting to settle
            </Text>

            {
                message !== "" && (
                    <Text style={styles.settled}>{message}</Text>
                )
            }

            {
                error !== "" && (
                    <Text style={styles.failed}>{error}</Text>
                )
            }

            <TouchableOpacity
                style={[
                    styles.button,
                    busy && styles.buttonDisabled
                ]}
                onPress={handleSync}
                disabled={busy}
            >
                {
                    busy
                        ? <ActivityIndicator color="white" />
                        : (
                            <Text style={styles.buttonText}>
                                Sync Now
                            </Text>
                        )
                }
            </TouchableOpacity>

            <FlatList
                style={styles.list}
                data={stored}
                keyExtractor={(item) => item.proof.requestId}
                ListEmptyComponent={
                    <Text style={styles.empty}>
                        No payments received yet.
                    </Text>
                }
                renderItem={({ item }) => (

                    <View style={styles.card}>

                        <Text style={styles.cardAmount}>
                            ₹ {item.proof.amount}
                        </Text>

                        <Text style={styles.text}>
                            From: {item.proof.senderId}
                        </Text>

                        <Text style={colorFor(item.status)}>
                            {item.status}
                            {item.reason ? " — " + item.reason : ""}
                        </Text>

                    </View>
                )}
            />

        </View>
    );
}

const styles = StyleSheet.create({

    container: {
        flex: 1,
        backgroundColor: "#fff",
        padding: 20,
        paddingTop: 50
    },

    title: {
        fontSize: 28,
        fontWeight: "bold",
        textAlign: "center",
        marginBottom: 15
    },

    amount: {
        fontSize: 38,
        fontWeight: "bold",
        textAlign: "center"
    },

    subtitle: {
        fontSize: 13,
        color: "#666",
        textAlign: "center",
        marginBottom: 20
    },

    button: {
        backgroundColor: "black",
        padding: 18,
        borderRadius: 10
    },

    buttonDisabled: {
        backgroundColor: "#999"
    },

    buttonText: {
        color: "white",
        fontSize: 18,
        textAlign: "center",
        fontWeight: "bold"
    },

    list: {
        marginTop: 20
    },

    card: {
        backgroundColor: "#f2f2f2",
        padding: 15,
        borderRadius: 10,
        marginBottom: 10
    },

    cardAmount: {
        fontSize: 22,
        fontWeight: "bold",
        marginBottom: 6
    },

    text: {
        fontSize: 12,
        color: "#444",
        marginBottom: 6
    },

    settled: {
        color: "green",
        fontWeight: "bold",
        textAlign: "center",
        marginBottom: 10
    },

    pendingText: {
        color: "#a67c00",
        fontWeight: "bold"
    },

    failed: {
        color: "red",
        fontWeight: "bold",
        textAlign: "center",
        marginBottom: 10
    },

    empty: {
        textAlign: "center",
        color: "#666",
        marginTop: 30
    }

});
