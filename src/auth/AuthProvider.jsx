import React, { useEffect, useRef, useState } from "react";
import { auth } from "../firebase";
import { onAuthStateChanged } from "firebase/auth";
import { AuthContext } from "./AuthContext";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [backendProfile, setBackendProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const loginUid = useRef(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, currentUser => {
      setUser(currentUser);
      if (!currentUser) {
        loginUid.current = null;
        setBackendProfile(null);
        setError(null);
        setLoading(false);
        return;
      }

      if (loginUid.current === currentUser.uid) {
        setLoading(false);
        return;
      }

      async function exchangeToken() {
        setLoading(true);
        setError(null);
        try {
          const token = await currentUser.getIdToken();
          const response = await fetch(`${API_BASE}/api/public/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token }),
          });
          if (!response.ok) throw new Error(`Backend login failed (${response.status})`);
          setBackendProfile(await response.json());
          loginUid.current = currentUser.uid;
        } catch (loginError) {
          console.error("Backend login failed:", loginError);
          setError(loginError.message || "Could not authenticate with the backend.");
        } finally {
          setLoading(false);
        }
      }

      exchangeToken();
    }, authError => {
      console.error("Auth state change error:", authError);
      setError(authError.message);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  return (
    <AuthContext.Provider value={{ user, backendProfile, loading, error }}>
      {children}
    </AuthContext.Provider>
  );
}