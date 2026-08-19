import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    ActivityIndicator
} from "react-native";

import { useEffect, useState } from "react";

import { CameraView, Camera } from "expo-camera";

import QRCode from "react-native-qrcode-svg";

import { router } from "expo-router";

import {
    getDeviceTokens,
    saveDeviceTokens
} from "../src/storage/deviceWallet";

import {
    saveOutgoingProof
} from "../src/storage/paymentProofs";

import { getUser } from "../src/storage/authStorage";

import {
    buildProof,
    selectExactTokens,
    isTokenExpired,
    MAX_TOKENS_PER_PAYMENT,
    OfflineToken,
    PaymentRequest,
    PaymentProof
} from "../src/utils/proof";

export default function SendScreen() {

    const [user, setUser] = useState<any>(null);

    const [tokens, setTokens] =
        useState<OfflineToken[]>([]);

    const [scanning, setScanning] = useState(false);
    const [scanned, setScanned] = useState(false);

    const [hasPermission, setHasPermission] =
        useState<boolean | null>(null);

    const [request, setRequest] =
        useState<PaymentRequest | null>(null);

    const [proof, setProof] =
        useState<PaymentProof | null>(null);

    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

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

        const stored = await getDeviceTokens();

        //  expired tokens are worthless — the backend
        //  rejects them, so never offer them for payment
        setTokens(
            (stored as OfflineToken[])
                .filter(t => !isTokenExpired(t))
        );
    };

    const spendable =
        tokens.reduce((sum, t) => sum + t.amount, 0);

    //  1. scan the payment request from the receiver
    const handleScan = ({ data }: any) => {

        if (scanned) return;

        setScanned(true);
        setScanning(false);
        setError("");

        try {

            const parsed = JSON.parse(data);

            if (
                !parsed.requestId ||
                !parsed.receiverId ||
                !parsed.amount
            ) {
                setError("That QR is not a payment request");
                return;
            }

            if (parsed.receiverId === user?._id) {
                setError("You cannot pay yourself");
                return;
            }

            setRequest(parsed);

        } catch {

            setError("Could not read that QR code");
        }
    };

    //  which tokens would we pay with?
    const selection = request
        ? selectExactTokens(tokens, request.amount)
        : null;

    const tooManyTokens =
        !!selection &&
        selection.length > MAX_TOKENS_PER_PAYMENT;

    //  2. pay
    const handlePay = async () => {

        if (!request || !selection || !user?._id) return;

        setBusy(true);

        try {

            const built = await buildProof(
                user._id,
                request,
                selection
            );

            //  keep a record for the sender
            await saveOutgoingProof(built);

            //  spent tokens leave the wallet immediately,
            //  so they can never be offered twice
            const spentIds =
                selection.map(t => t.tokenId);

            const remaining = tokens.filter(
                t => !spentIds.includes(t.tokenId)
            );

            await saveDeviceTokens(remaining);

            setTokens(remaining);

            setProof(built);

        } catch (e: any) {

            setError(
                e?.message || "Could not create the payment"
            );

        } finally {

            setBusy(false);
        }
    };

    //  ---------- 3. proof QR ----------
    if (proof) {

        return (

            <ScrollView contentContainerStyle={styles.center}>

                <Text style={styles.title}>
                    Show This To The Receiver
                </Text>

                <Text style={styles.amount}>
                    ₹ {proof.amount}
                </Text>

                <View style={styles.qrBox}>
                    <QRCode
                        value={JSON.stringify(proof)}
                        size={260}
                        ecl="L"
                    />
                </View>

                <Text style={styles.small}>
                    {proof.tokens.length} token(s) · request{" "}
                    {proof.requestId.slice(0, 8)}
                </Text>

                <Text style={styles.warn}>
                    These tokens have left your wallet.
                    The receiver must scan this QR.
                </Text>

                <TouchableOpacity
                    style={styles.button}
                    onPress={() => router.replace("/dashboard")}
                >
                    <Text style={styles.buttonText}>
                        Done
                    </Text>
                </TouchableOpacity>

            </ScrollView>
        );
    }

    //  ---------- 2. review the request ----------
    if (request) {

        return (

            <View style={styles.container}>

                <Text style={styles.title}>
                    Confirm Payment
                </Text>

                <Text style={styles.text}>
                    Paying {request.receiverName || "receiver"}
                </Text>

                <Text style={styles.amount}>
                    ₹ {request.amount}
                </Text>

                <Text style={styles.text}>
                    Offline balance: ₹ {spendable}
                </Text>

                {
                    !selection && (
                        <Text style={styles.error}>
                            {
                                spendable < request.amount
                                    ? "Not enough offline balance"
                                    : "Your tokens cannot make this amount exactly. Reserve smaller denominations and try again."
                            }
                        </Text>
                    )
                }

                {
                    tooManyTokens && (
                        <Text style={styles.error}>
                            This payment needs {selection!.length} tokens.
                            The QR can carry {MAX_TOKENS_PER_PAYMENT}.
                            Try a smaller amount.
                        </Text>
                    )
                }

                {
                    selection && !tooManyTokens && (
                        <Text style={styles.text}>
                            Paying with:{" "}
                            {selection.map(t => "₹" + t.amount).join(" + ")}
                        </Text>
                    )
                }

                {
                    error !== "" && (
                        <Text style={styles.error}>{error}</Text>
                    )
                }

                <TouchableOpacity
                    style={[
                        styles.button,
                        (!selection || tooManyTokens || busy) &&
                            styles.buttonDisabled
                    ]}
                    onPress={handlePay}
                    disabled={!selection || tooManyTokens || busy}
                >
                    {
                        busy
                            ? <ActivityIndicator color="white" />
                            : (
                                <Text style={styles.buttonText}>
                                    Pay ₹{request.amount}
                                </Text>
                            )
                    }
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={() => {
                        setRequest(null);
                        setScanned(false);
                        setError("");
                    }}
                    disabled={busy}
                >
                    <Text style={styles.link}>
                        Cancel
                    </Text>
                </TouchableOpacity>

            </View>
        );
    }

    //  ---------- 1. scan ----------
    return (

        <View style={styles.container}>

            <Text style={styles.title}>
                Offline Payment
            </Text>

            <Text style={styles.amount}>
                ₹ {spendable}
            </Text>

            <Text style={styles.text}>
                {tokens.length} usable token(s)
            </Text>

            {
                error !== "" && (
                    <Text style={styles.error}>{error}</Text>
                )
            }

            {
                hasPermission === false && (
                    <Text style={styles.error}>
                        Camera permission denied. Enable it
                        in your phone settings to pay.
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
                    setScanning(true);
                }}
            >
                <Text style={styles.buttonText}>
                    Scan Payment Request
                </Text>
            </TouchableOpacity>

        </View>
    );
}

const styles = StyleSheet.create({

    container: {
        flex: 1,
        justifyContent: "center",
        padding: 20,
        backgroundColor: "#fff"
    },

    center: {
        flexGrow: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        backgroundColor: "#fff"
    },

    title: {
        fontSize: 28,
        fontWeight: "bold",
        textAlign: "center",
        marginBottom: 20
    },

    amount: {
        fontSize: 40,
        fontWeight: "bold",
        textAlign: "center",
        marginBottom: 10
    },

    text: {
        fontSize: 16,
        textAlign: "center",
        marginBottom: 12
    },

    small: {
        fontSize: 12,
        color: "#666",
        marginTop: 12,
        textAlign: "center"
    },

    warn: {
        fontSize: 13,
        color: "#a00",
        marginTop: 12,
        textAlign: "center"
    },

    qrBox: {
        padding: 15,
        borderWidth: 1,
        borderColor: "#eee",
        borderRadius: 12,
        backgroundColor: "#fff"
    },

    cameraBox: {
        height: 280,
        marginBottom: 20,
        borderRadius: 10,
        overflow: "hidden"
    },

    camera: { flex: 1 },

    button: {
        backgroundColor: "black",
        padding: 18,
        borderRadius: 10,
        marginTop: 20,
        alignSelf: "stretch"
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

    link: {
        textAlign: "center",
        marginTop: 20,
        fontSize: 15
    },

    error: {
        color: "red",
        textAlign: "center",
        marginBottom: 12
    }

});
