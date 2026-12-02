import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBjnpvxlT-AxTLphmMCNI6qW378qdqP9Uw",
  authDomain: "ustago-637ee.firebaseapp.com",
  projectId: "ustago-637ee",
  storageBucket: "ustago-637ee.firebasestorage.app",
  messagingSenderId: "944085637978",
  appId: "1:944085637978:web:72fdf7ff22521bfa297563",
  measurementId: "G-W30NCB38T7"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app);