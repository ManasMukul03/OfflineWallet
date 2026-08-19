import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    ActivityIndicator,
    Alert
} from "react-native";

import { useState } from "react";

import API from "../src/services/api";

import { saveTokens, saveUser }
    from "../src/storage/authStorage";

import { router } from "expo-router";

export default function LoginScreen() {

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    //  set when the backend says the email is unverified
    const [needsVerification, setNeedsVerification] =
        useState(false);

    const handleLogin = async () => {

        if (!email.trim() || !password) {
            setError("Email and password are required");
            return;
        }

        setError("");
        setNeedsVerification(false);
        setLoading(true);

        try {

            const response = await API.post(
                "/users/login",
                {
                    email: email.trim().toLowerCase(),
                    password
                }
            );

            const {
                user,
                accessToken,
                refreshToken
            } = response.data.data;

            //  store BOTH tokens
            await saveTokens(
                accessToken,
                refreshToken
            );

            //  remember who is logged in (needed offline)
            await saveUser(user);

            router.replace("/dashboard");

        } catch (err: any) {

            //  no response = network problem, not bad credentials
            if (!err.response) {

                setError(
                    "Cannot reach the server. " +
                    "Check your connection."
                );

            } else if (err.response.status === 403) {

                setNeedsVerification(true);

                setError(
                    err.response.data?.message ||
                    "Please verify your email first"
                );

            } else {

                setError(
                    err.response.data?.message ||
                    "Login failed"
                );
            }

        } finally {

            setLoading(false);
        }
    };

    const handleResendVerification = async () => {

        setLoading(true);

        try {

            await API.post(
                "/users/resend-verification",
                { email: email.trim().toLowerCase() }
            );

            Alert.alert(
                "Email sent",
                "Check your inbox for a new verification link."
            );

        } catch (err: any) {

            Alert.alert(
                "Error",
                err.response?.data?.message ||
                "Could not send the email"
            );

        } finally {

            setLoading(false);
        }
    };

    return (

        <View style={styles.container}>

            <Text style={styles.title}>
                Offline Wallet
            </Text>

            <TextInput
                placeholder="Enter Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                editable={!loading}
                style={styles.input}
            />

            <TextInput
                placeholder="Enter Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                editable={!loading}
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
                style={[
                    styles.button,
                    loading && styles.buttonDisabled
                ]}
                onPress={handleLogin}
                disabled={loading}
            >

                {
                    loading
                        ? <ActivityIndicator color="white" />
                        : (
                            <Text style={styles.buttonText}>
                                Login
                            </Text>
                        )
                }

            </TouchableOpacity>

            {
                needsVerification && (

                    <TouchableOpacity
                        onPress={handleResendVerification}
                        disabled={loading}
                    >
                        <Text style={styles.link}>
                            Resend verification email
                        </Text>
                    </TouchableOpacity>
                )
            }

            <TouchableOpacity
                onPress={() =>
                    router.push("/forgot-password")
                }
                disabled={loading}
            >
                <Text style={styles.link}>
                    Forgot password?
                </Text>
            </TouchableOpacity>

            <TouchableOpacity
                onPress={() =>
                    router.push("/signup")
                }
                disabled={loading}
            >
                <Text style={styles.link}>
                    New here? Create an account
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
        fontSize: 32,
        fontWeight: "bold",
        textAlign: "center",
        marginBottom: 40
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
        padding: 15,
        borderRadius: 10,
        alignItems: "center"
    },

    buttonDisabled: {
        backgroundColor: "#666"
    },

    buttonText: {
        color: "white",
        fontSize: 18,
        fontWeight: "bold"
    },

    error: {
        color: "red",
        marginBottom: 20,
        textAlign: "center"
    },

    link: {
        textAlign: "center",
        marginTop: 20,
        fontSize: 15
    }

});
