import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    FlatList
} from "react-native";

import { useEffect, useState } from "react";

import { CameraView, Camera } from "expo-camera";

import {
    addIncomingProof,
    getIncomingProofs,
    getKnownRequestIds,
    StoredProof
} from "../src/storage/paymentProofs";

import { getUser } from "../src/storage/authStorage";

import { checkIncomingProof } from "../src/utils/proof";

export default function ReceiveScreen() {

    const [user, setUser] = useState<any>(null);

    const [stored, setStored] =
        useState<StoredProof[]>([]);

    const [scanning, setScanning] = useState(false);
    const [scanned, setScanned] = useState(false);

    const [hasPermission, setHasPermission] =
        useState<boolean | null>(null);

    const [error, setError] = useState("");
    const [accepted, setAccepted] = useState("");

    useEffect(() => {

        load();

        (async () => {

            const { status } =
                await Camera.requestCameraPermissionsAsync();

            setHasPermission(status === "granted");
        })();

    }, []);

    const load = async () => {

        setUser(await getUser());

        setStored(await getIncomingProofs());
    };

    const handleScan = async ({ data }: any) => {

        if (scanned) return;

        setScanned(true);
        setScanning(false);
        setError("");
        setAccepted("");

        let proof: any;

        try {
            proof = JSON.parse(data);
        } catch {
            setError("Could not read that QR code");
            return;
        }

        const known = await getKnownRequestIds();

        //  every check the backend will run, run here first
        const result = await checkIncomingProof(
            proof,
            user?._id,
            known
        );

        if (!result.ok) {
            setError(result.reason);
            return;
        }

        //  accepted, but NOT credited — the server
        //  decides that when we sync
        await addIncomingProof(proof);

        setAccepted(
            "Payment of Rs " + proof.amount +
            " accepted. Pending settlement."
        );

        load();
    };

    const pendingTotal = stored.reduce(
        (sum, s) =>
            s.status === "PENDING"
                ? sum + s.proof.amount
                : sum,
        0
    );

    return (

        <View style={styles.container}>

            <Text style={styles.title}>
                Receive Payment
            </Text>

            <Text style={styles.pending}>
                ₹ {pendingTotal}
            </Text>

            <Text style={styles.subtitle}>
                pending settlement
            </Text>

            {
                accepted !== "" && (
                    <Text style={styles.ok}>{accepted}</Text>
                )
            }

            {
                error !== "" && (
                    <Text style={styles.error}>{error}</Text>
                )
            }

            {
                hasPermission === false && (
                    <Text style={styles.error}>
                        Camera permission denied. Enable it
                        in your phone settings to receive.
                    </Text>
                )
            }

            {
                scanning && hasPermission && (

                    <View style={styles.cameraBox}>
                        <CameraView
                            style={styles.camera}
                            facing="back"
                            barcodeScannerSettings={{
                                barcodeTypes: ["qr"]
                            }}
                            onBarcodeScanned={
                                scanned ? undefined : handleScan
                            }
                        />
                    </View>
                )
            }

            <TouchableOpacity
                style={styles.button}
                onPress={() => {
                    setScanned(false);
                    setError("");
                    setAccepted("");
                    setScanning(true);
                }}
            >
                <Text style={styles.buttonText}>
                    Scan Payment QR
                </Text>
            </TouchableOpacity>

            <FlatList
                style={styles.list}
                data={stored}
                keyExtractor={(item) =>
                    item.proof.requestId
                }
                ListEmptyComponent={
                    <Text style={styles.empty}>
                        No payments received yet.
                    </Text>
                }
                renderItem={({ item }) => (

                    <View style={styles.card}>

                        <Text style={styles.amount}>
                            ₹ {item.proof.amount}
                        </Text>

                        <Text style={styles.text}>
                            From: {item.proof.senderId}
                        </Text>

                        <Text style={styles.text}>
                            {item.proof.tokens.length} token(s) ·{" "}
                            {new Date(
                                item.receivedAt
                            ).toLocaleString()}
                        </Text>

                        <Text
                            style={
                                item.status === "SETTLED"
                                    ? styles.ok
                                    : item.status === "PENDING"
                                        ? styles.text
                                        : styles.error
                            }
                        >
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

    pending: {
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

    cameraBox: {
        height: 260,
        marginBottom: 15,
        borderRadius: 10,
        overflow: "hidden"
    },

    camera: { flex: 1 },

    button: {
        backgroundColor: "black",
        padding: 18,
        borderRadius: 10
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

    amount: {
        fontSize: 24,
        fontWeight: "bold",
        marginBottom: 6
    },

    text: {
        fontSize: 12,
        color: "#444",
        marginBottom: 4
    },

    ok: {
        color: "green",
        fontWeight: "bold",
        marginBottom: 8,
        textAlign: "center"
    },

    error: {
        color: "red",
        fontWeight: "bold",
        marginBottom: 8,
        textAlign: "center"
    },

    empty: {
        textAlign: "center",
        color: "#666",
        marginTop: 30
    }

});
