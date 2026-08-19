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

import { router } from "expo-router";

export default function SignupScreen() {

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [registeredEmail, setRegisteredEmail] = useState("");

    //  Client-side validation
    //  (password length is checked here because the backend
    //   returns a generic 500 for a schema ValidationError)
    const validate = () => {

        if (!name.trim()) {
            return "Name is required";
        }

        if (!email.trim()) {
            return "Email is required";
        }

        if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
            return "Enter a valid email address";
        }

        if (password.length < 6) {
            return "Password must be at least 6 characters";
        }

        return "";
    };

    const handleSignup = async () => {

        const validationError = validate();

        if (validationError) {
            setError(validationError);
            return;
        }

        setError("");
        setLoading(true);

        try {

            const response = await API.post(
                "/users/signup",
                {
                    name: name.trim(),
                    email: email.trim().toLowerCase(),
                    password
                }
            );

            console.log(
                "SIGNUP RESPONSE:",
                response.data
            );

            //  Success — switch to the "verify your email" panel
            setRegisteredEmail(
                email.trim().toLowerCase()
            );

        } catch (err: any) {

            console.log(
                "SIGNUP ERROR:",
                err.response?.data
            );

            setError(
                err.response?.data?.message ||
                "Signup failed. Please try again."
            );

        } finally {

            setLoading(false);
        }
    };

    //  Verification-required panel
    const handleResend = async () => {

        setLoading(true);

        try {

            await API.post(
                "/users/resend-verification",
                { email: registeredEmail }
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

    if (registeredEmail) {

        return (

            <View style={styles.container}>

                <Text style={styles.title}>
                    Verify Your Email
                </Text>

                <Text style={styles.message}>
                    We sent a verification link to
                </Text>

                <Text style={styles.email}>
                    {registeredEmail}
                </Text>

                <Text style={styles.message}>
                    Open that link to activate your
                    account, then log in. The link
                    expires in 10 minutes.
                </Text>

                <TouchableOpacity
                    style={styles.button}
                    onPress={() =>
                        router.replace("/login")
                    }
                >
                    <Text style={styles.buttonText}>
                        Go to Login
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={handleResend}
                    disabled={loading}
                >
                    <Text style={styles.link}>
                        {
                            loading
                                ? "Sending..."
                                : "Resend verification email"
                        }
                    </Text>
                </TouchableOpacity>

            </View>
        );
    }

    //  Signup form
    return (

        <View style={styles.container}>

            <Text style={styles.title}>
                Create Account
            </Text>

            <TextInput
                placeholder="Full Name"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                editable={!loading}
                style={styles.input}
            />

            <TextInput
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                editable={!loading}
                style={styles.input}
            />

            <TextInput
                placeholder="Password (min 6 characters)"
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
                onPress={handleSignup}
                disabled={loading}
            >

                {
                    loading
                        ? <ActivityIndicator color="white" />
                        : (
                            <Text style={styles.buttonText}>
                                Sign Up
                            </Text>
                        )
                }

            </TouchableOpacity>

            <TouchableOpacity
                onPress={() =>
                    router.replace("/login")
                }
                disabled={loading}
            >
                <Text style={styles.link}>
                    Already have an account? Log in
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
    },

    message: {
        fontSize: 16,
        textAlign: "center",
        marginBottom: 15,
        lineHeight: 22
    },

    email: {
        fontSize: 17,
        fontWeight: "bold",
        textAlign: "center",
        marginBottom: 25
    }

});
