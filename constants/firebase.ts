import { initializeApp } from "firebase/app";
import { initializeAuth } from "firebase/auth";

// @ts-expect-error Firebase React Native entry exports this function,
// but the shared TypeScript declarations may not expose it.
import { getReactNativePersistence } from "firebase/auth";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD2GkG_pIsMx6-1cZTZH0emzzagnRDfexo",
  authDomain: "queuematelk.firebaseapp.com",
  projectId: "queuematelk",
  storageBucket: "queuematelk.firebasestorage.app",
  messagingSenderId: "753066139301",
  appId: "1:753066139301:web:d7d460f7d66f70c925f74c",
};

const app = initializeApp(firebaseConfig);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const db = getFirestore(app);

export default app;
