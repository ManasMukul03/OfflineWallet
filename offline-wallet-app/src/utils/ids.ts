import "react-native-get-random-values";

//  RFC4122 v4 UUID, using the crypto polyfill
//  that react-native-get-random-values installs
export const uuidv4 = (): string => {

    const bytes = new Uint8Array(16);

    (global as any).crypto.getRandomValues(bytes);

    //  version 4
    bytes[6] = (bytes[6] & 0x0f) | 0x40;

    //  variant 10xx
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const hex = Array.from(bytes)
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");

    return [
        hex.slice(0, 8),
        hex.slice(8, 12),
        hex.slice(12, 16),
        hex.slice(16, 20),
        hex.slice(20)
    ].join("-");
};
