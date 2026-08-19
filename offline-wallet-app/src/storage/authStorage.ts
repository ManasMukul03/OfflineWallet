import AsyncStorage from
    "@react-native-async-storage/async-storage";

export const saveAccessToken =
    async (token: string) => {

        await AsyncStorage.setItem(
            "accessToken",
            token
        );
    };

export const getAccessToken =
    async () => {

        return await AsyncStorage.getItem(
            "accessToken"
        );
    };

export const removeAccessToken =
    async () => {

        await AsyncStorage.removeItem(
            "accessToken"
        );
    };

const REFRESH_KEY = "refreshToken";

export const saveRefreshToken =
    async (token: string) => {

        await AsyncStorage.setItem(
            REFRESH_KEY,
            token
        );
    };

export const getRefreshToken =
    async () => {

        return await AsyncStorage.getItem(
            REFRESH_KEY
        );
    };

//  Save both tokens together (login + refresh rotation)
export const saveTokens =
    async (
        accessToken: string,
        refreshToken: string
    ) => {

        await AsyncStorage.multiSet([
            ["accessToken", accessToken],
            [REFRESH_KEY, refreshToken]
        ]);
    };

//  Wipe the session
export const clearAuthTokens =
    async () => {

        await AsyncStorage.multiRemove([
            "accessToken",
            REFRESH_KEY,
            USER_KEY
        ]);
    };

const USER_KEY = "authUser";

//  Who is logged in — needed offline for
//  receiverId (requests) and senderId (payments)
export const saveUser =
    async (user: any) => {

        await AsyncStorage.setItem(
            USER_KEY,
            JSON.stringify(user)
        );
    };

export const getUser =
    async () => {

        const raw =
            await AsyncStorage.getItem(USER_KEY);

        return raw ? JSON.parse(raw) : null;
    };
