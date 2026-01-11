import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { auth, db } from "../firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
} from "firebase/auth";
import { doc, setDoc, getDoc, updateDoc } from "firebase/firestore";

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);

  // Login State
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register State
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regRepeatPassword, setRegRepeatPassword] = useState("");
  const navigate = useNavigate();

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!auth) {
      alert("Authentication service not initialized");
      return;
    }
    try {
      const email = (loginEmail || '').trim().toLowerCase();
      const password = (loginPassword || '').trim();
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      
      // Check if user is blocked and update last login
      const userDocRef = doc(db, "users", userCredential.user.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) { // If user document exists
        if (userDoc.data().isBlocked) { // Check if blocked
          await auth.signOut();
          throw new Error("Your account has been blocked. Please contact support.");
        }
        // Update last login time
        await updateDoc(userDocRef, { lastLogin: new Date() }); 
      } else { // If user document does not exist, create it
        await setDoc(userDocRef, {
          email: userCredential.user.email,
          createdAt: new Date(),
          lastLogin: new Date(),
          isBlocked: false,
          role: 'user',
        });
      }

      alert("Login successful!");
      navigate("/");
    } catch (error) {
      if (error.code === 'auth/wrong-password') {
        alert('Wrong password. Please check for typos and try again.');
      } else if (error.code === 'auth/user-not-found') {
        alert('Email not found. Please check for typos or create an account.');
      } else if (error.code === 'auth/too-many-requests') {
        alert('Too many attempts. Please wait a moment and try again.');
      } else if (error.code === 'auth/invalid-credential' || error.code === 'auth/invalid-email') {
        alert('Invalid email format or credential. Please check your input.');
      } else {
        alert(`Login failed: ${error.message}`);
      }
      console.error("Login error:", error);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (regPassword !== regRepeatPassword) {
      alert("Passwords do not match!");
      return;
    }
    if (!auth || !db) {
      alert("Services not initialized");
      return;
    }
    // This uses the standard Firebase email link verification.
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        regEmail,
        regPassword
      );
      const user = userCredential.user;
      // Send verification email
      await sendEmailVerification(user);
      // Save user data to Firestore
      await setDoc(doc(db, "users", user.uid), {
        email: user.email,
        createdAt: new Date(),
        lastLogin: new Date(),
        isBlocked: false,
        role: 'user',
      });
      alert("Account created! Please check your email for a verification link and then login.");
      setIsLogin(true);
    } catch (error) {
      if (error.code === 'auth/email-already-in-use') {
        alert('This email address is already registered. Please log in instead.');
      } else {
        alert(`Registration failed: ${error.message}`);
      }
      console.error("Registration error:", error);
    }
  };

  return (
    <div className="py-10 px-4">
      <div className="w-full max-w-md mx-auto bg-white p-6 rounded-lg shadow-md">
        <div className="mb-4">
          <Link to="/" className="text-blue-600 hover:underline text-sm">&larr; Back to Home</Link>
        </div>
        <h2 className="text-2xl font-bold mb-6 text-center text-gray-800">
          {isLogin ? "Login" : "Create Account"}
        </h2>

        {isLogin ? (
        <form onSubmit={handleLoginSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              required
              className="mt-1 block w-full border border-gray-300 rounded-md p-2 focus:ring-blue-500 focus:border-blue-500"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input
              type="password"
              required
              className="mt-1 block w-full border border-gray-300 rounded-md p-2 focus:ring-blue-500 focus:border-blue-500"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="w-full bg-blue-700 text-white py-2 px-4 rounded-md hover:bg-blue-800 transition-colors"
          >
            Login
          </button>
          <div className="text-center mt-4">
            <span className="text-sm text-gray-600">Don't have an account? </span>
            <button
              type="button"
              onClick={() => setIsLogin(false)}
              className="text-sm text-blue-600 hover:underline"
            >
              Sign up
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              required
              className="mt-1 block w-full border border-gray-300 rounded-md p-2 focus:ring-blue-500 focus:border-blue-500"
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Password</label>
            <input
              type="password"
              required
              className="mt-1 block w-full border border-gray-300 rounded-md p-2 focus:ring-blue-500 focus:border-blue-500"
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Repeat Password</label>
            <input
              type="password"
              required
              className="mt-1 block w-full border border-gray-300 rounded-md p-2 focus:ring-blue-500 focus:border-blue-500"
              value={regRepeatPassword}
              onChange={(e) => setRegRepeatPassword(e.target.value)}
            />
          </div>
          <button
            type="submit"
            className="w-full bg-blue-700 text-white py-2 px-4 rounded-md hover:bg-blue-800 transition-colors"
          >
            Create Account
          </button>
          <div className="text-center mt-4">
            <span className="text-sm text-gray-600">Already have an account? </span>
            <button
              type="button"
              onClick={() => setIsLogin(true)}
              className="text-sm text-blue-600 hover:underline"
            >
              Login
            </button>
          </div>
        </form>
      )}
      </div>
    </div>
  );
};

export default Auth;
