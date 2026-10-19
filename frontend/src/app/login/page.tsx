
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { motion } from "motion/react";

import { AuthShell } from "@/components/auth/auth-shell";
import { loginUser } from "@/lib/api";
import { saveSession } from "@/lib/auth-storage";
import "../auth.css";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const response = await loginUser({
        email: email.trim(),
        password,
      });

      saveSession(response);
      router.push("/dashboard");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Unable to sign in",
      );
      setLoading(false);
    }
  }

  return (
    <AuthShell mode="login">
      <div className="auth-form-heading">
        <span className="auth-form-eyebrow">WELCOME BACK</span>
        <h1>
          Sign in to
          <br />
          your workspace<span>.</span>
        </h1>
        <p>
          Good to have you back. Pick up where you left off.
        </p>
      </div>

      <form
        className="auth-form"
        onSubmit={handleSubmit}
        aria-busy={loading}
      >
        <div className="auth-field">
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            disabled={loading}
          />
        </div>

        <div className="auth-field">
          <label htmlFor="login-password">Password</label>
          <div className="auth-password-field">
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              disabled={loading}
            />
            <button
              type="button"
              className="auth-password-toggle"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        {error && (
          <motion.div
            className="auth-error"
            role="alert"
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {error}
          </motion.div>
        )}

        <button
          className="auth-submit"
          type="submit"
          disabled={loading}
        >
          <span>
            {loading ? "Signing you in..." : "Sign in to ARCHIFY"}
          </span>
          {loading ? (
            <span className="auth-spinner" aria-hidden="true" />
          ) : (
            <span className="auth-submit-arrow" aria-hidden="true">
              ↗
            </span>
          )}
        </button>
      </form>

      <div className="auth-form-bottom">
        <span>Don&apos;t have an account?</span>
        <Link href="/register">Create your workspace access →</Link>
      </div>
    </AuthShell>
  );
}
