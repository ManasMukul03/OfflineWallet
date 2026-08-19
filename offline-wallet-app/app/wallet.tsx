import {
    View,
    Text,
    StyleSheet,
    FlatList
} from "react-native";

import { useEffect, useState } from "react";

import {
    getDeviceTokens
} from "../src/storage/deviceWallet";

import {
    verifyTokenSignature
} from "../src/utils/verifyToken";

import { isTokenExpired } from "../src/utils/proof";

export default function WalletScreen() {

    const [tokens, setTokens] =
        useState<any[]>([]);

    //  tokenId -> signature valid?
    const [verified, setVerified] =
        useState<Record<string, boolean>>({});

    useEffect(() => {

        loadWallet();

    }, []);

    const loadWallet = async () => {

        const storedTokens =
            await getDeviceTokens();

        setTokens(storedTokens);

        //  verify every token locally — no internet needed
        const results: Record<string, boolean> = {};

        for (const token of storedTokens) {

            results[token.tokenId] =
                await verifyTokenSignature(token);
        }

        setVerified(results);
    };

    //  only unexpired, genuine tokens are spendable
    const spendable = tokens.reduce(
        (sum, t) =>
            verified[t.tokenId] && !isTokenExpired(t)
                ? sum + t.amount
                : sum,
        0
    );

    return (

        <View style={styles.container}>

            <Text style={styles.title}>
                Offline Wallet
            </Text>

            <Text style={styles.balance}>
                ₹ {spendable}
            </Text>

            <Text style={styles.subtitle}>
                {tokens.length} token(s) stored
            </Text>

            <FlatList
                data={tokens}
                keyExtractor={(item) =>
                    item.tokenId
                }
                ListEmptyComponent={
                    <Text style={styles.empty}>
                        No offline tokens yet.
                        Reserve some balance first.
                    </Text>
                }
                renderItem={({ item }) => {

                    const ok = verified[item.tokenId];
                    const expired = isTokenExpired(item);

                    return (

                        <View style={styles.card}>

                            <Text style={styles.amount}>
                                ₹ {item.amount}
                            </Text>

                            <Text style={styles.text}>
                                {item.tokenId}
                            </Text>

                            <Text style={styles.text}>
                                Expires:{" "}
                                {new Date(
                                    item.expiresAt
                                ).toLocaleString()}
                            </Text>

                            <Text
                                style={
                                    ok && !expired
                                        ? styles.valid
                                        : styles.invalid
                                }
                            >
                                {
                                    ok === undefined
                                        ? "Checking…"
                                        : !ok
                                            ? "✗ Invalid signature"
                                            : expired
                                                ? "✗ Expired"
                                                : "✓ Verified"
                                }
                            </Text>

                        </View>
                    );
                }}
            />

        </View>
    );
}

const styles = StyleSheet.create({

    container: {
        flex: 1,
        backgroundColor: "#fff",
        padding: 20
    },

    title: {
        fontSize: 32,
        fontWeight: "bold",
        marginTop: 50,
        marginBottom: 10,
        textAlign: "center"
    },

    balance: {
        fontSize: 40,
        fontWeight: "bold",
        textAlign: "center"
    },

    subtitle: {
        fontSize: 14,
        color: "#666",
        textAlign: "center",
        marginBottom: 25
    },

    empty: {
        textAlign: "center",
        color: "#666",
        marginTop: 40
    },

    card: {
        backgroundColor: "#f2f2f2",
        padding: 20,
        borderRadius: 12,
        marginBottom: 15
    },

    amount: {
        fontSize: 28,
        fontWeight: "bold",
        marginBottom: 10
    },

    text: {
        fontSize: 12,
        marginBottom: 5,
        color: "#444"
    },

    valid: {
        color: "green",
        fontWeight: "bold",
        marginTop: 8
    },

    invalid: {
        color: "red",
        fontWeight: "bold",
        marginTop: 8
    }

});
