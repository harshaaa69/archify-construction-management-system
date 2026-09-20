"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

import { registerUser } from "@/lib/api";
import { UserRole } from "@/types/auth";

const roles: {
  value: Exclude<UserRole, "admin">;
  label: string;
}[] = [
  {
    value: "client",
    label: "Client",
  },
  {
    value: "architect",
    label: "Architect",
  },
  {
    value: "civil_engineer",
    label: "Civil Engineer",
  },
  {
    value: "contractor",
    label: "Contractor",
  },
  {
    value: "worker",
    label: "Worker",
  },
];

export default function RegisterPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] =
    useState<Exclude<UserRole, "admin">>("client");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      await registerUser({
        full_name: fullName,
        email,
        phone: phone || null,
        password,
        role,
      });

      router.push("/login");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to create account",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f5f7] px-6 py-16">
      <div className="w-full max-w-lg">
        <Link
          href="/"
          className="mb-10 block text-center text-xl font-semibold tracking-tight"
        >
          ARCHIFY
        </Link>

        <div className="rounded-[2rem] bg-white p-8 shadow-[0_20px_60px_rgba(0,0,0,0.06)] sm:p-10">
          <h1 className="text-3xl font-semibold tracking-tight">
            Create your account
          </h1>

          <p className="mt-2 text-[#6e6e73]">
            Get started with your construction workspace.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="fullName"
                className="mb-2 block text-sm font-medium"
              >
                Full name
              </label>

              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none transition focus:border-[#0071e3] focus:bg-white"
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none transition focus:border-[#0071e3] focus:bg-white"
                placeholder="name@example.com"
              />
            </div>

            <div>
              <label
                htmlFor="phone"
                className="mb-2 block text-sm font-medium"
              >
                Phone number
              </label>

              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none transition focus:border-[#0071e3] focus:bg-white"
                placeholder="Enter your phone number"
              />
            </div>

            <div>
              <label
                htmlFor="role"
                className="mb-2 block text-sm font-medium"
              >
                Role
              </label>

              <select
                id="role"
                value={role}
                onChange={(event) =>
                  setRole(
                    event.target.value as Exclude<UserRole, "admin">,
                  )
                }
                className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none transition focus:border-[#0071e3] focus:bg-white"
              >
                {roles.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium"
              >
                Password
              </label>

              <input
                id="password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="h-12 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-4 outline-none transition focus:border-[#0071e3] focus:bg-white"
                placeholder="Minimum 8 characters"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-xl bg-[#1d1d1f] font-medium text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-[#6e6e73]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-[#0071e3] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}