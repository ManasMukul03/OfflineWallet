import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Alert,
    ActivityIndicator
} from "react-native";

import { useCallback, useState } from "react";

import API from "../src/services/api";

import {
    addDeviceTokens
} from "../src/storage/deviceWallet";

import { router, useFocusEffect } from "expo-router";

export default function ReserveScreen() {

    const [amount, setAmount] = useState("");

    const [available, setAvailable] =
        useState<number | null>(null);

    const [loadingBalance, setLoadingBalance] =
        useState(true);

    const [submitting, setSubmitting] =
        useState(false);

    const value = Number(amount);

    //  Show what there is to reserve against.
    const loadBalance = async () => {

        setLoadingBalance(true);

        try {

            const response = await API.get("/wallet");

            setAvailable(
                response.data?.data?.availableBalance ?? null
            );

        } catch {
            //  offline or failed - leave it unknown rather
            //  than showing a wrong number
            setAvailable(null);

        } finally {
            setLoadingBalance(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadBalance();
        }, [])
    );

    //  Everything that would make the server reject us,
    //  checked before the request goes out.
    const validate = (): string | null => {

        if (!amount.trim()) {
            return "Enter an amount";
        }

        if (!Number.isInteger(value) || value <= 0) {
            return "Amount must be a whole number";
        }

        //  tokens come in denominations down to 5, so
        //  anything else cannot be broken into exact tokens
        if (value % 5 !== 0) {
            return "Amount must be a multiple of 5";
        }

        if (available !== null && value > available) {
            return "You only have Rs " + available + " available";
        }

        return null;
    };

    const problem = validate();

    const handleReserve = async () => {

        if (problem) {
            Alert.alert("Check the amount", problem);
            return;
        }

        setSubmitting(true);

        try {

            const response = await API.post(
                "/wallet/reserve",
                { amount: value }
            );

            //  APPEND - never overwrite tokens already held
            await addDeviceTokens(response.data.tokens);

            Alert.alert(
                "Reserved",
                "Rs " + value + " is now available offline"
            );

            router.back();

        } catch (error: any) {

            if (!error.response) {

                Alert.alert(
                    "No connection",
                    "You must be online to reserve offline balance."
                );

            } else {

                Alert.alert(
                    "Reserve failed",
                    error.response?.data?.message ||
                    "Reserve failed"
                );
            }

        } finally {
            setSubmitting(false);
        }
    };

    const quickPicks = [100, 500, 1000];

    return (

        <View style={styles.container}>

            <Text style={styles.title}>
                Reserve Offline Balance
            </Text>

            <View style={styles.balanceBox}>

                <Text style={styles.balanceLabel}>
                    Available to reserve
                </Text>

                {loadingBalance ? (
                    <ActivityIndicator />
                ) : (
                    <Text style={styles.balanceValue}>
                        {available === null
                            ? "Unknown (offline)"
                            : "Rs " + available}
                    </Text>
                )}

            </View>

            <TextInput
                placeholder="Enter amount"
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                style={styles.input}
                editable={!submitting}
            />

            {amount.trim().length > 0 && problem && (
                <Text style={styles.hint}>
                    {problem}
                </Text>
            )}

            <View style={styles.quickRow}>

                {quickPicks.map(q => (

                    <TouchableOpacity
                        key={q}
                        style={styles.quickButton}
                        disabled={submitting}
                        onPress={() =>
                            setAmount(String(q))
                        }
                    >
                        <Text style={styles.quickText}>
                            {q}
                        </Text>
                    </TouchableOpacity>
                ))}

            </View>

            <TouchableOpacity
                style={[
                    styles.button,
                    (submitting || !!problem) &&
                    styles.buttonDisabled
                ]}
                onPress={handleReserve}
                disabled={submitting || !!problem}
            >

                {submitting ? (
                    <ActivityIndicator color="white" />
                ) : (
                    <Text style={styles.buttonText}>
                        Reserve Balance
                    </Text>
                )}

            </TouchableOpacity>

            <Text style={styles.note}>
                Reserved tokens are stored on this phone and
                expire 24 hours after they are issued.
            </Text>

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

    title: {
        fontSize: 28,
        fontWeight: "bold",
        marginBottom: 24,
        textAlign: "center"
    },

    balanceBox: {
        backgroundColor: "#f5f5f5",
        borderRadius: 12,
        padding: 18,
        marginBottom: 24
    },

    balanceLabel: {
        fontSize: 14,
        color: "#666"
    },

    balanceValue: {
        fontSize: 28,
        fontWeight: "bold",
        marginTop: 4
    },

    input: {
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: 10,
        padding: 15,
        fontSize: 16
    },

    hint: {
        color: "#c00",
        marginTop: 8,
        marginLeft: 4
    },

    quickRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginTop: 16,
        marginBottom: 24
    },

    quickButton: {
        flex: 1,
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: 10,
        paddingVertical: 12,
        marginHorizontal: 4
    },

    quickText: {
        textAlign: "center",
        fontSize: 16,
        fontWeight: "600"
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

    note: {
        marginTop: 20,
        color: "#666",
        fontSize: 13,
        textAlign: "center"
    }

});
