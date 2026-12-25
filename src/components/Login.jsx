import { useContext, useState } from "react";
import { AuthContext } from "../auth/AuthContext";
import { signInWithGoogle } from "../firebase";
import radioLogo from "../assets/RadioHeaven_Logo.jpeg";

export default function Login() {
  const { user } = useContext(AuthContext);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return null;

  async function handleSignIn() {
    setError("");
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (signInError) {
      setError(signInError.message || "Google sign-in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-screen">
      <section className="login-brand-panel">
        <img src={radioLogo} alt="Radio Heaven" className="login-logo" />
        <p className="login-kicker">A HOME FOR SOUND & SPIRIT</p>
        <h1>Listen with<br /><em>intention.</em></h1>
        <p className="login-description">Songs, voices, and messages worth returning to.</p>
        <div className="login-spectrum"><span /><span /><span /><span /><span /><span /><span /><span /><span /></div>
      </section>
      <section className="login-form-panel">
        <div className="login-form-content">
          <p className="login-kicker">RADIO HEAVEN</p>
          <h2>Welcome back</h2>
          <p className="login-description">Sign in to continue to your listening space.</p>
          {error && <p className="login-error" role="alert">{error}</p>}
          <button onClick={handleSignIn} disabled={loading} className="google-signin">
            <svg aria-hidden="true" viewBox="0 0 48 48" width="19" height="19"><path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z"/><path fill="#FF3D00" d="M24 44c5.5 0 10.1-1.8 13.5-4.7l-6.6-5c-1.8 1.2-4 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.5H5.8v5.2A20 20 0 0 0 24 44Z"/><path fill="#4CAF50" d="M12.6 27.7a12 12 0 0 1 0-7.4v-5.2H5.8a20 20 0 0 0 0 17.8l6.8-5.2Z"/><path fill="#1976D2" d="M24 11.8c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.8 29.5 4 24 4A20 20 0 0 0 5.8 15.1l6.8 5.2C14.2 15.4 18.7 11.8 24 11.8Z"/></svg>
            {loading ? "Connecting to Google…" : "Continue with Google"}
          </button>
          <p className="login-footnote">Your library is waiting where you left it.</p>
        </div>
      </section>
    </main>
  );
}