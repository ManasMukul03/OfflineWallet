import {
    View,
    Text,
    StyleSheet,
    FlatList,
    RefreshControl,
    ActivityIndicator
} from "react-native";

import { useCallback, useState } from "react";

import { useFocusEffect } from "expo-router";

import API from "../src/services/api";

type HistoryItem = {
    transactionId: string;
    direction: "SENT" | "RECEIVED";
    amount: number;
    tokenCount: number;
    counterparty: {
        name: string;
        email: string;
    };
    settledAt: string;
};

export default function HistoryScreen() {

    const [items, setItems] =
        useState<HistoryItem[]>([]);

    const [loading, setLoading] = useState(true);
    const [isOffline, setIsOffline] = useState(false);
    const [loadedOnce, setLoadedOnce] = useState(false);

    const load = async () => {

        setLoading(true);

        try {

            const response =
                await API.get("/ledger/my-history");

            setItems(response.data?.data || []);
            setIsOffline(false);
            setLoadedOnce(true);

        } catch (error: any) {

            //  no response = no network. Keep whatever is
            //  already on screen instead of blanking it.
            if (!error.response) {
                setIsOffline(true);
            }

        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            load();
        }, [])
    );

    const formatDate = (iso: string) => {

        if (!iso) return "";

        const d = new Date(iso);

        return d.toLocaleDateString() +
            ", " +
            d.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
            });
    };

    const renderItem = ({ item }: { item: HistoryItem }) => {

        const received = item.direction === "RECEIVED";

        return (

            <View style={styles.row}>

                <View style={styles.rowTop}>

                    <Text
                        style={[
                            styles.direction,
                            received
                                ? styles.received
                                : styles.sent
                        ]}
                    >
                        {item.direction}
                    </Text>

                    <Text
                        style={[
                            styles.amount,
                            received
                                ? styles.received
                                : styles.sent
                        ]}
                    >
                        {received ? "+" : "-"} Rs {item.amount}
                    </Text>

                </View>

                <View style={styles.rowMid}>

                    <Text style={styles.party}>
                        {received ? "from " : "to "}
                        {item.counterparty.name}
                    </Text>

                    <Text style={styles.tokens}>
                        {item.tokenCount}
                        {item.tokenCount === 1
                            ? " token"
                            : " tokens"}
                    </Text>

                </View>

                <Text style={styles.date}>
                    {formatDate(item.settledAt)}
                </Text>

            </View>
        );
    };

    if (loading && !loadedOnce) {

        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" />
            </View>
        );
    }

    return (

        <View style={styles.screen}>

            <Text style={styles.title}>
                Transaction History
            </Text>

            {isOffline && (
                <View style={styles.offlineBanner}>
                    <Text style={styles.offlineText}>
                        Offline - showing last loaded history
                    </Text>
                </View>
            )}

            <Text style={styles.note}>
                Settled payments only. Payments waiting to be
                synced are on the Sync screen.
            </Text>

            <FlatList
                data={items}
                keyExtractor={item => item.transactionId}
                renderItem={renderItem}
                refreshControl={
                    <RefreshControl
                        refreshing={loading}
                        onRefresh={load}
                    />
                }
                ListEmptyComponent={
                    <View style={styles.center}>
                        <Text style={styles.empty}>
                            No settled transactions yet.
                        </Text>
                        <Text style={styles.empty}>
                            Payments appear here after they sync.
                        </Text>
                    </View>
                }
                contentContainerStyle={
                    items.length === 0
                        ? styles.emptyContainer
                        : styles.listContent
                }
            />

        </View>
    );
}

const styles = StyleSheet.create({

    screen: {
        flex: 1,
        backgroundColor: "#fff",
        paddingTop: 60,
        paddingHorizontal: 20
    },

    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center"
    },

    title: {
        fontSize: 26,
        fontWeight: "bold",
        marginBottom: 12,
        textAlign: "center"
    },

    offlineBanner: {
        backgroundColor: "#fff3cd",
        borderRadius: 8,
        padding: 12,
        marginBottom: 12
    },

    offlineText: {
        color: "#856404",
        textAlign: "center",
        fontWeight: "600"
    },

    note: {
        color: "#666",
        fontSize: 12,
        marginBottom: 12,
        textAlign: "center"
    },

    listContent: {
        paddingBottom: 40
    },

    emptyContainer: {
        flexGrow: 1
    },

    row: {
        backgroundColor: "#f5f5f5",
        borderRadius: 12,
        padding: 16,
        marginBottom: 12
    },

    rowTop: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center"
    },

    rowMid: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: 6
    },

    direction: {
        fontSize: 12,
        fontWeight: "700",
        letterSpacing: 1
    },

    amount: {
        fontSize: 20,
        fontWeight: "bold"
    },

    received: {
        color: "#1b7f3b"
    },

    sent: {
        color: "#c0392b"
    },

    party: {
        fontSize: 15,
        color: "#333"
    },

    tokens: {
        fontSize: 13,
        color: "#666"
    },

    date: {
        fontSize: 12,
        color: "#888",
        marginTop: 6
    },

    empty: {
        color: "#666",
        textAlign: "center"
    }

});
