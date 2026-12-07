import React, { createContext, useEffect, useState } from "react";
import { auth } from "../firebase";
import { onAuthStateChanged } from "firebase/auth";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    
    try {
      const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        setLoading(false);
        setError(null);
      }, (error) => {
        console.error("Auth state change error:", error);
        setError(error.message);
        setLoading(false);
      });
      return unsubscribe;
    } catch (err) {
      console.error("AuthProvider error:", err);
      setError(err.message);
      setLoading(false);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading , error}}>
      {children}
    </AuthContext.Provider>
  );
}