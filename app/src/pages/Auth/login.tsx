"use client";

import Link from "next/link";
import { useRouter } from "next/router";
import { FormEvent, useEffect, useState, Suspense } from "react";

import { AuthLayout } from "@/components/auth/auth-layout";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";

function LoginContent() {
  const { login, user, loading } = useAuth();
  const router = useRouter();
  const requestedPath = typeof router.query.next === "string" ? router.query.next : undefined;
  const nextPath = requestedPath?.startsWith("/") && !requestedPath.startsWith("//") &&
    !requestedPath.includes("\\") && !/\s/.test(requestedPath) ? requestedPath : "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (router.isReady && !loading && user) void router.replace(nextPath);
  }, [loading, nextPath, router, user]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const result = await login(email, password, rememberMe);
    if (!result.success) {
      setError(result.error ?? "Unable to sign in.");
      setSubmitting(false);
      return;
    }
    router.replace(nextPath);
  }

  return <AuthLayout title="Welcome back" subtitle="Sign in to continue to your developer workspace.">
    <form onSubmit={submit} className="space-y-5">
      {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}
      <label className="block space-y-2 text-sm font-medium text-ink"><span>Email address</span>
        <Input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" className="h-11" />
      </label>
      <div className="space-y-2 text-sm font-medium text-ink">
        <div className="flex items-center justify-between">
          <span>Password</span>
          <Link href="/forgot-password" className="text-xs font-normal text-accent hover:underline">
            Forgot password?
          </Link>
        </div>
        <PasswordInput value={password} onChange={setPassword} autoComplete="current-password" />
      </div>
      <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-muted"><input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} className="h-4 w-4 rounded border-base-border accent-accent" /> <span>Remember me on this device</span></label>
      <Button type="submit" disabled={submitting} className="h-11 w-full shadow-lg shadow-accent/20">{submitting ? "Signing in…" : "Sign in to DevOS"}</Button>
    </form>
    <p className="mt-6 text-center text-sm text-ink-muted">New to DevOS? <Link href="/signup" className="font-medium text-accent hover:underline">Create an account</Link></p>
  </AuthLayout>;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<AuthLayout title="Welcome back" subtitle="Sign in to continue to your developer workspace."><div className="space-y-5"><div className="h-11 rounded-lg bg-base-200 animate-pulse" /><div className="h-11 rounded-lg bg-base-200 animate-pulse" /><div className="h-11 rounded-lg bg-base-200 animate-pulse" /></div></AuthLayout>}>
      <LoginContent />
    </Suspense>
  );
}
