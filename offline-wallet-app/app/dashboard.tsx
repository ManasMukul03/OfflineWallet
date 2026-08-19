import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    RefreshControl,
    ActivityIndicator
} from "react-native";

import { router, useFocusEffect } from "expo-router";

import { useCallback, useState } from "react";

import API from "../src/services/api";

import {
    clearAuthTokens
} from "../src/storage/authStorage";

import {
    getDeviceTokens,
    clearDeviceTokens
} from "../src/storage/deviceWallet";

import {
    getIncomingProofs
} from "../src/storage/paymentProofs";

import {
    isTokenExpired,
    OfflineToken
} from "../src/utils/proof";

type ServerBalances = {
    totalBalance: number;
    availableBalance: number;
    reservedOfflineBalance: number;
    issuedTokens: {
        count: number;
        value: number;
    };
};

export default function DashboardScreen() {

    const [server, setServer] =
        useState<ServerBalances | null>(null);

    const [offlineValue, setOfflineValue] = useState(0);
    const [offlineCount, setOfflineCount] = useState(0);
    const [pendingCount, setPendingCount] = useState(0);

    const [loading, setLoading] = useState(true);
    const [isOffline, setIsOffline] = useState(false);

    //  Local numbers come from device storage, so they are
    //  always available - even with no network at all.
    const loadLocal = async () => {

        const tokens = await getDeviceTokens();

        const usable = tokens.filter(
            (t: OfflineToken) => !isTokenExpired(t)
        );

        setOfflineCount(usable.length);

        setOfflineValue(
            usable.reduce(
                (sum: number, t: OfflineToken) =>
                    sum + t.amount,
                0
            )
        );

        const proofs = await getIncomingProofs();

        setPendingCount(
            proofs.filter(
                p => p.status === "PENDING"
            ).length
        );
    };

    const loadServer = async () => {

        try {

            const response = await API.get("/wallet");

            setServer(response.data?.data || null);
            setIsOffline(false);

        } catch (error: any) {

            //  no response object = no network. Keep the
            //  numbers we already have and say so, never
            //  wipe them.
            if (!error.response) {
                setIsOffline(true);
            }
        }
    };

    const load = async () => {

        setLoading(true);

        await loadLocal();
        await loadServer();

        setLoading(false);
    };

    //  Refresh whenever the screen regains focus, so balances
    //  update after reserving, paying or syncing.
    useFocusEffect(
        useCallback(() => {
            load();
        }, [])
    );

    //  Logout
    const handleLogout = async () => {

        try {
            //  invalidate the refresh token server-side
            await API.post("/users/logout");
        } catch {
            //  offline or already expired - log out locally anyway
        }

        await clearAuthTokens();

        //  offline tokens belong to the user who reserved
        //  them - never leave them for the next login
        await clearDeviceTokens();

        router.replace("/login");
    };

    const money = (n: number | undefined) =>
        n === undefined || n === null
            ? "--"
            : "Rs " + n;

    return (

        <ScrollView
            style={styles.screen}
            contentContainerStyle={styles.container}
            refreshControl={
                <RefreshControl
                    refreshing={loading}
                    onRefresh={load}
                />
            }
        >

            <Text style={styles.title}>
                Offline Wallet
            </Text>

            {isOffline && (
                <View style={styles.offlineBanner}>
                    <Text style={styles.offlineText}>
                        Offline - showing last known balances
                    </Text>
                </View>
            )}

            {/*  Server-side money  */}
            <View style={styles.card}>

                <Text style={styles.cardLabel}>
                    Available balance
                </Text>

                {loading && !server ? (
                    <ActivityIndicator />
                ) : (
                    <Text style={styles.bigValue}>
                        {money(server?.availableBalance)}
                    </Text>
                )}

                <View style={styles.row}>
                    <Text style={styles.cardLabel}>
                        Reserved for offline
                    </Text>
                    <Text style={styles.cardValue}>
                        {money(server?.reservedOfflineBalance)}
                    </Text>
                </View>

            </View>

            {/*  Device-side money - works with no network  */}
            <View style={styles.card}>

                <Text style={styles.cardLabel}>
                    Spendable on this phone
                </Text>

                <Text style={styles.bigValue}>
                    Rs {offlineValue}
                </Text>

                <View style={styles.row}>
                    <Text style={styles.cardLabel}>
                        Offline tokens held
                    </Text>
                    <Text style={styles.cardValue}>
                        {offlineCount}
                    </Text>
                </View>

                <View style={styles.row}>
                    <Text style={styles.cardLabel}>
                        Waiting to sync
                    </Text>
                    <Text style={styles.cardValue}>
                        {pendingCount}
                    </Text>
                </View>

            </View>

            <TouchableOpacity
                style={styles.button}
                onPress={() =>
                    router.push("/reserve")
                }
            >
                <Text style={styles.buttonText}>
                    Reserve Offline Balance
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.button}
                onPress={() =>
                    router.push("/wallet")
                }
            >
                <Text style={styles.buttonText}>
                    Offline Wallet
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.button}
                onPress={() =>
                    router.push("/send")
                }
            >
                <Text style={styles.buttonText}>
                    Offline Payment
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.button}
                onPress={() =>
                    router.push("/request")
                }
            >
                <Text style={styles.buttonText}>
                    Request Payment
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.button}
                onPress={() =>
                    router.push("/receive")
                }
            >
                <Text style={styles.buttonText}>
                    Receive Offline Payment
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.button}
                onPress={() =>
                    router.push("/sync")
                }
            >
                <Text style={styles.buttonText}>
                    Sync Transactions
                    {pendingCount > 0
                        ? "  (" + pendingCount + ")"
                        : ""}
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.button}
                onPress={() =>
                    router.push("/history")
                }
            >
                <Text style={styles.buttonText}>
                    Transaction History
                </Text>
            </TouchableOpacity>

            {/*  Logout Button */}
            <TouchableOpacity
                style={styles.logoutButton}
                onPress={handleLogout}
            >
                <Text style={styles.buttonText}>
                    Logout
                </Text>
            </TouchableOpacity>

        </ScrollView>
    );
}

const styles = StyleSheet.create({

    screen: {
        flex: 1,
        backgroundColor: "#fff"
    },

    container: {
        padding: 20,
        paddingTop: 60,
        paddingBottom: 40
    },

    title: {
        fontSize: 28,
        fontWeight: "bold",
        marginBottom: 20,
        textAlign: "center"
    },

    offlineBanner: {
        backgroundColor: "#fff3cd",
        borderRadius: 8,
        padding: 12,
        marginBottom: 16
    },

    offlineText: {
        color: "#856404",
        textAlign: "center",
        fontWeight: "600"
    },

    card: {
        backgroundColor: "#f5f5f5",
        borderRadius: 12,
        padding: 18,
        marginBottom: 16
    },

    cardLabel: {
        fontSize: 14,
        color: "#666"
    },

    cardValue: {
        fontSize: 15,
        fontWeight: "700"
    },

    bigValue: {
        fontSize: 32,
        fontWeight: "bold",
        marginTop: 4,
        marginBottom: 10
    },

    row: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 6
    },

    button: {
        backgroundColor: "black",
        padding: 18,
        borderRadius: 10,
        marginBottom: 14
    },

    logoutButton: {
        backgroundColor: "red",
        padding: 18,
        borderRadius: 10,
        marginTop: 10
    },

    buttonText: {
        color: "white",
        fontSize: 18,
        textAlign: "center",
        fontWeight: "bold"
    }

});
