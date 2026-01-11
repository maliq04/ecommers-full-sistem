// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore, initializeFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
// It's recommended to store these values in an .env file
const firebaseConfig = {
  apiKey: "AIzaSyDCCC3HHfOWLWpuJe5XCnR3E7z42HRod0E",
  authDomain: "all-in-one-store-b0c06.firebaseapp.com",
  databaseURL: "https://all-in-one-store-b0c06-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "all-in-one-store-b0c06",
  storageBucket: "all-in-one-store-b0c06.appspot.com",
  messagingSenderId: "940514217402",
  appId: "1:940514217402:web:08a862c72bb7d28cdd2183",
  measurementId: "G-YCP667GWTV"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

let analytics;
try {
  analytics = getAnalytics(app);
} catch (error) {
  console.warn("Firebase Analytics failed to initialize (likely blocked by ad blocker):", error);
}

const auth = getAuth(app);
let db;
try {
  // Try to force long polling to fix "Unknown SID" / 400 errors
  db = initializeFirestore(app, { experimentalForceLongPolling: true });
} catch (error) {
  // If already initialized (e.g. during HMR), use the existing instance
  db = getFirestore(app);
}

export { app, auth, db, analytics };