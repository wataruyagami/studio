
type FirebaseConfig = {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
    measurementId?: string;
};

// This function will be used to load the config from environment variables
// both on the server and the client.
export function getFirebaseConfig(): FirebaseConfig {
    const firebaseConfig: FirebaseConfig = {
        apiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
        authDomain: "studio-7050084680-2c4aa.firebaseapp.com",
        projectId: "studio-7050084680-2c4aa",
        storageBucket: "studio-7050084680-2c4aa.appspot.com",
        messagingSenderId: "613516650883",
        appId: "1:613516650883:web:74795a16dd2fa067bb2eb6",
        measurementId: "",
    };

    if (!firebaseConfig.apiKey) {
        throw new Error("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not set in the environment variables.");
    }

    return firebaseConfig;
}
