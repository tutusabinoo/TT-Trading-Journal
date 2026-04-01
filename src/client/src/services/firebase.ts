import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDtZX2yxNAsnBJ3AJV83W-IZlXEg_UASdg",
  authDomain: "tt-trading-journal.firebaseapp.com",
  projectId: "tt-trading-journal",
  storageBucket: "tt-trading-journal.firebasestorage.app",
  messagingSenderId: "148363520405",
  appId: "1:148363520405:web:9f85494a82d6a06dfe6e9c"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
