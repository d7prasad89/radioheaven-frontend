import { useContext } from "react";
import './App.css'
import { AuthProvider } from "./auth/AuthProvider";
import { AuthContext } from "./auth/AuthContext";
import Login from "./components/Login";
import { signOut } from "./firebase";
import Dashboard from './dashboard/RadioHome'


function AppContent() {
  const { user, loading, error } = useContext(AuthContext);

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (error) {
    return <main className="auth-error" role="alert"><h1>Could not connect your account</h1><p>{error}</p><button onClick={signOut}>Sign out and try again</button></main>;
  }

  return user ? <Dashboard /> : <Login />;
}

function App() {

  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App
