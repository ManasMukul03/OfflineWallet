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

import {
    router,
    useLocalSearchParams
} from "expo-router";

import API from "../src/services/api";

export default function ResetPasswordScreen() {

    const params = useLocalSearchParams<{ email?: string }>();

    const [email, setEmail] =
        useState(params.email || "");

    const [code, setCode] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");

    const [submitting, setSubmitting] = useState(false);

    //  Check everything the server would reject, before
    //  spending one of the five allowed attempts.
    const validate = (): string | null => {

        if (!email.trim()) return "Enter your email";

        if (!/^[0-9]{6}$/.test(code.trim()))
            return "The code is 6 digits";

        if (password.length < 6)
            return "Password must be at least 6 characters";

        if (password !== confirm)
            return "Passwords do not match";

        return null;
    };

    const problem = validate();

    const handleReset = async () => {

        if (problem) {
            Alert.alert("Check the form", problem);
            return;
        }

        setSubmitting(true);

        try {

            await API.post("/users/reset-password", {
                email: email.trim().toLowerCase(),
                code: code.trim(),
                password
            });

            Alert.alert(
                "Password changed",
                "You can now log in with your new password."
            );

            router.replace("/login");

        } catch (error: any) {

            if (!error.response) {

                Alert.alert(
                    "No connection",
                    "You must be online to reset your password."
                );

            } else {

                Alert.alert(
                    "Reset failed",
                    error.response?.data?.message ||
                    "Invalid or expired code"
                );
            }

        } finally {
            setSubmitting(false);
        }
    };

    return (

        <View style={styles.container}>

            <Text style={styles.title}>
                Reset Password
            </Text>

            <Text style={styles.subtitle}>
                Enter the 6-digit code from your email and
                choose a new password.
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

            <TextInput
                placeholder="6-digit code"
                value={code}
                onChangeText={setCode}
                keyboardType="number-pad"
                maxLength={6}
                style={[styles.input, styles.codeInput]}
                editable={!submitting}
            />

            <TextInput
                placeholder="New password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                style={styles.input}
                editable={!submitting}
            />

            <TextInput
                placeholder="Confirm new password"
                value={confirm}
                onChangeText={setConfirm}
                secureTextEntry
                style={styles.input}
                editable={!submitting}
            />

            {(code.length > 0 || password.length > 0) &&
                problem && (
                    <Text style={styles.hint}>
                        {problem}
                    </Text>
                )}

            <TouchableOpacity
                style={[
                    styles.button,
                    (submitting || !!problem) &&
                    styles.buttonDisabled
                ]}
                onPress={handleReset}
                disabled={submitting || !!problem}
            >

                {submitting ? (
                    <ActivityIndicator color="white" />
                ) : (
                    <Text style={styles.buttonText}>
                        Change Password
                    </Text>
                )}

            </TouchableOpacity>

            <Text style={styles.note}>
                Codes expire after 10 minutes. After 5 wrong
                attempts you must request a new one.
            </Text>

            <TouchableOpacity
                onPress={() =>
                    router.replace("/forgot-password")
                }
            >
                <Text style={styles.link}>
                    Send me a new code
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
        marginBottom: 24
    },

    input: {
        borderWidth: 1,
        borderColor: "#ccc",
        borderRadius: 10,
        padding: 15,
        fontSize: 16,
        marginBottom: 14
    },

    codeInput: {
        letterSpacing: 8,
        textAlign: "center",
        fontSize: 22
    },

    hint: {
        color: "#c00",
        marginBottom: 12,
        marginLeft: 4
    },

    button: {
        backgroundColor: "black",
        padding: 18,
        borderRadius: 10,
        marginTop: 6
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
        color: "#666",
        fontSize: 12,
        textAlign: "center",
        marginTop: 16
    },

    link: {
        color: "#0066cc",
        textAlign: "center",
        marginTop: 18,
        fontSize: 15
    }

});
