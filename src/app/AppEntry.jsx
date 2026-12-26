import { lazy, Suspense, useEffect, useState } from "react";
import {
  browserLocalPersistence, inMemoryPersistence, setPersistence, createUserWithEmailAndPassword, GoogleAuthProvider, onIdTokenChanged, sendEmailVerification,
  sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile,
} from "@firebase/auth";
import * as Tabs from "@radix-ui/react-tabs";
import { Button } from "../components/ui/button";
import { Card, Field } from "../components/ui/workspace";
import { links } from "../links";
import { firebaseAuth } from "./lib/firebase";
import { supabase } from "./lib/supabase";
import { authErrorMessage } from "./utils/authError";
import "./workspace.css";
import { legalSections } from "./constants/legal";

const Workspace = lazy(() => import("./Workspace"));

export function AppBrand() {
  return <a href="/" className="brand"><img src="/images/brand-64.png" alt="" width="37" height="37" />InvoiceFlow</a>;
}
const actionSettings = () => ({ url: new URL("/app", window.location.origin).href });

export default function AppEntry() {
  const [session, setSession] = useState(undefined);
  const sync = user => setSession(user ? { user, verified: user.emailVerified } : null);
  useEffect(() => {
    document.title = "InvoiceFlow | Workspace";
    if (firebaseAuth) return onIdTokenChanged(firebaseAuth, sync, () => sync(null));
  }, []);
  if (!supabase) return <AuthFrame><h1>Workspace setup required</h1><p>Connect the existing InvoiceFlow Firebase and Supabase projects in the website environment.</p></AuthFrame>;
  if (session === undefined) return <AuthFrame><p role="status">Checking your session…</p></AuthFrame>;
  if (!session) return <AuthScreen />;
  if (!session.verified) return <Verify user={session.user} sync={sync} />;
  return <Suspense fallback={<main className="loading-workspace" role="status">Opening workspace…</main>}>
    <Workspace key={session.user.uid} user={session.user} />
  </Suspense>;
}

function AuthFrame({ children }) {
  return <main className="auth-screen"><div className="auth-panel"><Card><div className="auth-brand"><AppBrand /></div>{children}</Card><a className="support-link" href={"mailto:" + links.supportEmail}>Contact support</a></div></main>;
}
function AuthScreen() {
  const [mode, setMode] = useState("signin");
  const [remember, setRemember] = useState(true);
  const prepareSession = () => setPersistence(firebaseAuth, remember ? browserLocalPersistence : inMemoryPersistence);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  function change(next) {
    setMode(next);
    setError("");
    setMessage("");
  }
  async function act(action) {
    setBusy(true);
    setError("");
    setMessage("");
    try { await action(); }
    catch (failure) {
      setError(failure.code === "auth/unauthorized-domain"
        ? "Google sign-in requires this website domain to be authorized in Firebase."
        : authErrorMessage(failure));
    } finally { setBusy(false); }
  }
  return <AuthFrame>
    <h1>{mode === "recover" ? "Reset your password" : mode === "signup" ? "Create your account" : "Your InvoiceFlow workspace"}</h1>
    <p className="muted">{mode === "recover" ? "Enter the email you use for InvoiceFlow." : mode === "signup" ? "Use at least 8 characters for your password." : "Use the same account you use on Android."}</p>
    {mode !== "recover" && <Tabs.Root value={mode} onValueChange={change}>
      <Tabs.List aria-label="Account action" className="auth-tabs">
        <Tabs.Trigger value="signin" disabled={busy}>Sign in</Tabs.Trigger>
        <Tabs.Trigger value="signup" disabled={busy}>Sign up</Tabs.Trigger>
      </Tabs.List>
    </Tabs.Root>}
    <form className="auth-form" key={mode} onSubmit={event => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      const email = values.get("email").trim();
      const password = values.get("password");
      void act(async () => {
        if (mode === "recover") {
          await sendPasswordResetEmail(firebaseAuth, email, actionSettings());
          setMessage("If an account exists for this address, you’ll receive a password reset email.");
          return;
        }
        await prepareSession();
        if (mode === "signup") {
          const { user } = await createUserWithEmailAndPassword(firebaseAuth, email, password);
          await updateProfile(user, { displayName: values.get("name").trim() });
          await sendEmailVerification(user, actionSettings());
        } else await signInWithEmailAndPassword(firebaseAuth, email, password);
      });
    }}>
      {mode === "signup" && <Field label="Your name" name="name" autoComplete="name" required />}
      <Field label="Email address" name="email" type="email" autoComplete="email" required />
      {mode !== "recover" && <><Field label="Password" name="password" type={visible ? "text" : "password"} minLength={mode === "signup" ? 8 : undefined} autoComplete={mode === "signup" ? "new-password" : "current-password"} required />
        <label className="check-field"><input type="checkbox" checked={visible} onChange={e => setVisible(e.target.checked)} />Show password</label></>}
      {mode === "signin" && <label className="check-field"><input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} />Remember session</label>}
      <Button disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "recover" ? "Send reset link" : "Sign in"}</Button>
    </form>
    {mode === "signup" && <details className="mt-2"><summary className="cursor-pointer">Terms and conditions</summary><p className="muted">By creating an account, you agree to these terms.</p>{legalSections.map(({title, text}) => <section className="mt-2" key={title}><h3>{title}</h3><p>{text}</p></section>)}</details>}
    {error && <p className="alert" role="alert">{error}</p>}
    {message && <p className="success" role="status">{message}</p>}
    <div className="auth-options">
      {mode !== "recover" && <Button className="google-signin" disabled={busy} variant="outline" onClick={() => act(async () => { await prepareSession(); await signInWithPopup(firebaseAuth, new GoogleAuthProvider()); })}><img src="/images/google-mark.svg" width="20" height="20" alt="" />Continue with Google</Button>}
      <button type="button" className="text-action auth-recovery-link" disabled={busy} onClick={() => change(mode === "recover" ? "signin" : "recover")}>{mode === "recover" ? "Back to sign in" : "Forgot password?"}</button>
    </div>
  </AuthFrame>;
}

function Verify({ user, sync }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function act(action) {
    setBusy(true);
    try { setMessage(await action()); }
    catch (error) { setMessage(authErrorMessage(error)); }
    finally { setBusy(false); }
  }
  return <AuthFrame><h1>Verify your email</h1><p className="muted">Use the verification link sent to {user.email}, then return here.</p>
    <div className="auth-options">
      <Button disabled={busy} onClick={() => act(async () => {
        await user.reload();
        if (user.emailVerified) {
          await user.getIdToken(true);
          sync(user);
        }
        return "Verification is still pending.";
      })}>Check verification</Button>
      <Button disabled={busy} variant="outline" onClick={() => act(async () => {
        await sendEmailVerification(user, actionSettings());
        return "Verification email requested.";
      })}>Resend email</Button>
      <Button disabled={busy} variant="outline" onClick={() => act(() => signOut(firebaseAuth))}>Sign out</Button>
    </div>
    {message && <p className="mt-4" role="status">{message}</p>}
  </AuthFrame>;
}

