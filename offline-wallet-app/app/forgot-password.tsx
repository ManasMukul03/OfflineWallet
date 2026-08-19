import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Alert,
    ActivityIndicator
} from "react-native";

import { useState } from "react";

import { router } from "expo-router";

import API from "../src/services/api";

export default function ForgotPasswordScreen() {

    const [email, setEmail] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleSend = async () => {

        if (!email.trim()) {
            Alert.alert("Email required", "Enter your email address");
            return;
        }

        setSubmitting(true);

        try {

            await API.post(
                "/users/forgot-password",
                { email: email.trim().toLowerCase() }
            );

            //  Same message either way - the server never
            //  reveals whether the account exists.
            Alert.alert(
                "Check your email",
                "If that email is registered, a 6-digit code is on its way. It expires in 10 minutes."
            );

            router.push({
                pathname: "/reset-password",
                params: { email: email.trim().toLowerCase() }
            });

        } catch (error: any) {

            if (!error.response) {

                Alert.alert(
                    "No connection",
                    "You must be online to reset your password."
                );

            } else {

                Alert.alert(
                    "Request failed",
                    error.response?.data?.message ||
                    "Could not send the reset code"
                );
            }

        } finally {
            setSubmitting(false);
        }
    };

    return (

        <View style={styles.container}>

            <Text style={styles.title}>
                Forgot Password
            </Text>

            <Text style={styles.subtitle}>
                Enter your account email and we will send you
                a 6-digit reset code.
            </Text>

            <TextInput
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.input}
                editable={!submitting}
            />

            <TouchableOpacity
                style={[
                    styles.button,
                    submitting && styles.buttonDisabled
                ]}
                onPress={handleSend}
                disabled={submitting}
            >

                {submitting ? (
                    <ActivityIndicator color="white" />
                ) : (
                    <Text style={styles.buttonText}>
                        Send Reset Code
                    </Text>
                )}

            </TouchableOpacity>

            <TouchableOpacity
                onPress={() =>
                    router.push("/reset-password")
                }
            >
                <Text style={styles.link}>
                    I already have a code
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                onPress={() => router.back()}
            >
                <Text style={styles.link}>
                    Back to login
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

    title: {
        fontSize: 28,
        fontWeight: "bold",
        marginBottom: 12,
        textAlign: "center"
    },

    subtitle: {
        color: "#666",
        textAlign: "center",
        marginBottom: 28
    },

    input: {
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: 10,
        padding: 15,
        fontSize: 16,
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

    link: {
        color: "#0066cc",
        textAlign: "center",
        marginTop: 18,
        fontSize: 15
    }

});
