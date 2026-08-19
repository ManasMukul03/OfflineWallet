import AsyncStorage from
    "@react-native-async-storage/async-storage";

//  Save offline tokens
export const saveDeviceTokens =
    async (tokens: any[]) => {

        await AsyncStorage.setItem(
            "deviceTokens",
            JSON.stringify(tokens)
        );
    };

//  Read wallet tokens
export const getDeviceTokens =
    async () => {

        const tokens =
            await AsyncStorage.getItem(
                "deviceTokens"
            );

        return tokens
            ? JSON.parse(tokens)
            : [];
    };

//  Remove wallet tokens
export const clearDeviceTokens =
    async () => {

        await AsyncStorage.removeItem(
            "deviceTokens"
        );
    };

//  Add newly reserved tokens WITHOUT destroying the ones
//  already on the device. Reserving twice must never wipe
//  the first batch.
export const addDeviceTokens =
    async (tokens: any[]) => {

        const existing = await getDeviceTokens();

        await AsyncStorage.setItem(
            "deviceTokens",
            JSON.stringify([...existing, ...tokens])
        );
    };
