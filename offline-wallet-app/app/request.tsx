import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ScrollView
} from "react-native";

import { useEffect, useState } from "react";

import QRCode from "react-native-qrcode-svg";

import { getUser } from "../src/storage/authStorage";

import { uuidv4 } from "../src/utils/ids";

export default function RequestScreen() {

    const [user, setUser] = useState<any>(null);

    const [amount, setAmount] = useState("");

    const [error, setError] = useState("");

    const [request, setRequest] = useState<any>(null);

    useEffect(() => {

        loadUser();

    }, []);

    const loadUser = async () => {

        const stored = await getUser();

        setUser(stored);
    };

    const handleCreate = () => {

        const value = Number(amount);

        if (!value || value <= 0) {
            setError("Enter a valid amount");
            return;
        }

        //  tokens exist only in 5/10/20/50/100/200/500,
        //  and we do not do change — so the amount must
        //  be payable exactly
        if (value % 5 !== 0) {
            setError("Amount must be a multiple of 5");
            return;
        }

        if (!user?._id) {
            setError("Not logged in. Please log in again.");
            return;
        }

        setError("");

        //  built entirely on-device — works with no internet
        setRequest({
            requestId: uuidv4(),
            receiverId: user._id,
            receiverName: user.name,
            amount: value,
            timestamp: new Date().toISOString()
        });
    };

    //  QR with the request
    if (request) {

        return (

            <ScrollView
                contentContainerStyle={styles.center}
            >

                <Text style={styles.title}>
                    Payment Request
                </Text>

                <Text style={styles.amount}>
                    ₹ {request.amount}
                </Text>

                <Text style={styles.text}>
                    Ask the sender to scan this
                </Text>

                <View style={styles.qrBox}>
                    <QRCode
                        value={JSON.stringify(request)}
                        size={250}
                    />
                </View>

                <Text style={styles.small}>
                    Request ID: {request.requestId}
                </Text>

                <TouchableOpacity
                    style={styles.button}
                    onPress={() => {
                        setRequest(null);
                        setAmount("");
                    }}
                >
                    <Text style={styles.buttonText}>
                        New Request
                    </Text>
                </TouchableOpacity>

            </ScrollView>
        );
    }

    //  amount entry
    return (

        <View style={styles.container}>

            <Text style={styles.title}>
                Request Payment
            </Text>

            <Text style={styles.text}>
                Receiving as {user?.name || "..."}
            </Text>

            <TextInput
                placeholder="Enter amount"
                value={amount}
                onChangeText={setAmount}
                keyboardType="numeric"
                style={styles.input}
            />

            {
                error !== "" && (
                    <Text style={styles.error}>
                        {error}
                    </Text>
                )
            }

            <TouchableOpacity
                style={styles.button}
                onPress={handleCreate}
            >
                <Text style={styles.buttonText}>
                    Create Payment Request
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
        marginBottom: 10
    },

    text: {
        fontSize: 16,
        textAlign: "center",
        marginBottom: 20
    },

    small: {
        fontSize: 11,
        color: "#666",
        marginTop: 15,
        textAlign: "center"
    },

    qrBox: {
        padding: 15,
        backgroundColor: "#fff",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#eee"
    },

    input: {
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: 10,
        padding: 15,
        marginBottom: 20
    },

    button: {
        backgroundColor: "black",
        padding: 18,
        borderRadius: 10,
        marginTop: 25,
        alignSelf: "stretch"
    },

    buttonText: {
        color: "white",
        fontSize: 18,
        textAlign: "center",
        fontWeight: "bold"
    },

    error: {
        color: "red",
        marginBottom: 15,
        textAlign: "center"
    }

});
