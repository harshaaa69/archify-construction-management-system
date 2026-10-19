
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { motion } from "motion/react";

import { AuthShell } from "@/components/auth/auth-shell";
import { registerUser } from "@/lib/api";
import type { UserRole } from "@/types/auth";
import "../auth.css";

type RegistrationRole = Exclude<UserRole, "admin">;

const roles: { value: RegistrationRole; label: string }[] = [
  { value: "client", label: "Client" },
  { value: "architect", label: "Architect" },
  { value: "civil_engineer", label: "Civil Engineer" },
  { value: "contractor", label: "Contractor" },
  { value: "worker", label: "Worker" },
];

export default function RegisterPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<RegistrationRole>("client");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (new TextEncoder().encode(password).length > 72) {
      setError("Password must not exceed 72 bytes.");
      return;
    }

    setLoading(true);

    try {
      await registerUser({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || null,
        password,
        role,
      });

      router.push("/login");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Unable to create your account",
      );
      setLoading(false);
    }
  }

  return (
    <AuthShell mode="register">
      <div className="auth-form-heading auth-register-heading">
        <span className="auth-form-eyebrow">BEGIN WITH ARCHIFY</span>
        <h1>
          A better way
          <br />
          to build<span>.</span>
        </h1>
        <p>
          Create your account and connect to your construction workspace.
        </p>
      </div>

      <form
        className="auth-form auth-register-form"
        onSubmit={handleSubmit}
        aria-busy={loading}
      >
        <div className="auth-field">
          <label htmlFor="register-name">Full name</label>
          <input
            id="register-name"
            name="fullName"
            type="text"
            autoComplete="name"
            placeholder="Your full name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            minLength={2}
            maxLength={120}
            required
            disabled={loading}
          />
        </div>

        <div className="auth-field">
          <label htmlFor="register-email">Email address</label>
          <input
            id="register-email"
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

        <div className="auth-register-grid">
          <div className="auth-field">
            <label htmlFor="register-phone">
              Phone number <span className="auth-optional">Optional</span>
            </label>
            <input
              id="register-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="Phone number"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              minLength={10}
              maxLength={20}
              disabled={loading}
            />
          </div>

          <div className="auth-field">
            <label htmlFor="register-role">Your role</label>
            <select
              id="register-role"
              name="role"
              value={role}
              onChange={(event) =>
                setRole(event.target.value as RegistrationRole)
              }
              disabled={loading}
              required
            >
              {roles.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="register-password">Password</label>
          <div className="auth-password-field">
            <input
              id="register-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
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

        <div className="auth-field">
          <label htmlFor="register-confirm">Confirm password</label>
          <input
            id="register-confirm"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Enter your password again"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            minLength={8}
            required
            disabled={loading}
          />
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
            {loading ? "Creating your account..." : "Create account"}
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
        <span>Already have an ARCHIFY account?</span>
        <Link href="/login">Sign in →</Link>
      </div>
    </AuthShell>
  );
}
