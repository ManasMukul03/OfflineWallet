import axios from "axios";

import Constants from "expo-constants";

import { Platform } from "react-native";

import { router } from "expo-router";

import {
    getAccessToken,
    getRefreshToken,
    saveTokens,
    clearAuthTokens
} from "../storage/authStorage";

//  Backend port from the backend .env
const BACKEND_PORT = 5000;

const resolveBaseURL = () => {

    //  1. Explicit override — used for production builds
    //     (set EXPO_PUBLIC_API_URL in .env.local)
    if (process.env.EXPO_PUBLIC_API_URL) {

        return `${process.env.EXPO_PUBLIC_API_URL}/api/v1`;
    }

    //  2. Derive the host from the Expo dev server.
    //     hostUri looks like "10.127.49.176:8081"
    const hostUri =
        Constants.expoConfig?.hostUri;

    let host = hostUri?.split(":")[0];

    //  3. An Android emulator cannot reach the host
    //     machine through localhost — 10.0.2.2 is its
    //     alias for the host loopback
    if (
        Platform.OS === "android" &&
        (host === "localhost" || host === "127.0.0.1")
    ) {

        host = "10.0.2.2";
    }

    //  4. Last resort, so the app still boots
    if (!host) {

        console.warn(
            "Could not resolve API host from Expo. " +
            "Set EXPO_PUBLIC_API_URL in .env.local"
        );

        host = "localhost";
    }

    return `http://${host}:${BACKEND_PORT}/api/v1`;
};

const API = axios.create({
    baseURL: resolveBaseURL()
});

console.log("API BASE URL:", API.defaults.baseURL);

//  Attach JWT automatically
API.interceptors.request.use(

    async (config) => {

        // Don't add token for login/signup endpoints
        if (config.url?.includes('/login') || config.url?.includes('/signup') || config.url?.includes('/verify')) {
            return config;
        }

        const token =
            await getAccessToken();

        if (token) {

            console.log("TOKEN:", token);

            config.headers.Authorization =
                `Bearer ${token}`;
        }

        return config;
    },

    (error) => {

        return Promise.reject(error);
    }
);

//  Endpoints that must never trigger a refresh attempt
const AUTH_FREE_PATHS = [
    "/login",
    "/signup",
    "/refresh",
    "/verify",
    "/resend-verification",
    "/forgot-password",
    "/reset-password"
];

const isAuthFreePath = (url?: string) =>
    !!url &&
    AUTH_FREE_PATHS.some(p => url.includes(p));

//  Only one refresh call in flight at a time
let refreshPromise: Promise<string> | null = null;

const runRefresh = async () => {

    const refreshToken = await getRefreshToken();

    if (!refreshToken) {
        throw new Error("No refresh token stored");
    }

    //  plain axios — must NOT pass through this interceptor
    const response = await axios.post(
        `${API.defaults.baseURL}/users/refresh`,
        { refreshToken }
    );

    const {
        accessToken,
        refreshToken: newRefreshToken
    } = response.data.data;

    //  server rotates the refresh token — store BOTH
    await saveTokens(accessToken, newRefreshToken);

    return accessToken as string;
};

API.interceptors.response.use(

    (response) => response,

    async (error) => {

        const original: any = error.config;

        //  No response at all = network/offline.
        //  NEVER log out here — offline is normal for this app.
        if (!error.response) {
            return Promise.reject(error);
        }

        if (
            error.response.status !== 401 ||
            !original ||
            original._retry ||
            isAuthFreePath(original.url)
        ) {
            return Promise.reject(error);
        }

        original._retry = true;

        try {

            if (!refreshPromise) {
                refreshPromise = runRefresh()
                    .finally(() => {
                        refreshPromise = null;
                    });
            }

            const newAccessToken = await refreshPromise;

            original.headers.Authorization =
                `Bearer ${newAccessToken}`;

            //  replay the original request
            return API(original);

        } catch (refreshError) {

            //  refresh genuinely failed → session is over
            await clearAuthTokens();

            router.replace("/login");

            return Promise.reject(refreshError);
        }
    }
);

export default API;
