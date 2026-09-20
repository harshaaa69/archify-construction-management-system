"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import Sidebar from "@/components/dashboard/sidebar";
import Topbar from "@/components/dashboard/topbar";
import { getCurrentUser } from "@/lib/api";
import {
  clearSession,
  getAccessToken,
  getStoredUser,
  updateStoredUser,
} from "@/lib/auth-storage";
import { User } from "@/types/auth";

export default function DashboardPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function initializeDashboard() {
      const token = getAccessToken();

      if (!token) {
        clearSession();
        router.replace("/login");
        return;
      }

      const storedUser = getStoredUser();

      if (storedUser) {
        setUser(storedUser);
      }

      try {
        const currentUser = await getCurrentUser(token);

        updateStoredUser(currentUser);
        setUser(currentUser);
      } catch {
        clearSession();
        router.replace("/login");
      } finally {
        setLoading(false);
      }
    }

    initializeDashboard();
  }, [router]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f5f7]">
        <p className="text-sm font-medium text-[#6e6e73]">
          Loading workspace...
        </p>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <Sidebar role={user.role} />

      <div className="lg:pl-64">
        <Topbar user={user} />

        <main className="px-6 py-8 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-col gap-3">
              <p className="text-sm font-medium uppercase tracking-[0.16em] text-[#86868b]">
                Dashboard
              </p>

              <h1 className="text-4xl font-semibold tracking-[-0.04em] text-[#1d1d1f] sm:text-5xl">
                Project overview
              </h1>

              <p className="max-w-2xl text-[#6e6e73]">
                Monitor construction activity, project progress and important
                updates from one workspace.
              </p>
            </div>

            <section className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-[1.75rem] bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-[#6e6e73]">
                  Active Projects
                </p>

                <p className="mt-5 text-4xl font-semibold tracking-tight">
                  0
                </p>

                <p className="mt-2 text-sm text-[#86868b]">
                  No active projects yet
                </p>
              </div>

              <div className="rounded-[1.75rem] bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-[#6e6e73]">
                  Project Progress
                </p>

                <p className="mt-5 text-4xl font-semibold tracking-tight">
                  0%
                </p>

                <p className="mt-2 text-sm text-[#86868b]">
                  Progress will appear here
                </p>
              </div>

              <div className="rounded-[1.75rem] bg-white p-6 shadow-sm">
                <p className="text-sm font-medium text-[#6e6e73]">
                  Pending Updates
                </p>

                <p className="mt-5 text-4xl font-semibold tracking-tight">
                  0
                </p>

                <p className="mt-2 text-sm text-[#86868b]">
                  No pending updates
                </p>
              </div>

              <div className="rounded-[1.75rem] bg-[#1d1d1f] p-6 text-white shadow-sm">
                <p className="text-sm font-medium text-white/60">
                  Delay Risk
                </p>

                <p className="mt-5 text-4xl font-semibold tracking-tight">
                  --
                </p>

                <p className="mt-2 text-sm text-white/50">
                  Available after project analysis
                </p>
              </div>
            </section>

            <section className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
              <div className="min-h-80 rounded-[2rem] bg-white p-7 shadow-sm">
                <p className="text-sm font-medium text-[#6e6e73]">
                  Project Activity
                </p>

                <div className="flex h-64 items-center justify-center">
                  <div className="text-center">
                    <p className="font-medium text-[#1d1d1f]">
                      No project activity yet
                    </p>

                    <p className="mt-2 text-sm text-[#86868b]">
                      Project updates will appear here.
                    </p>
                  </div>
                </div>
              </div>

              <div className="min-h-80 rounded-[2rem] bg-white p-7 shadow-sm">
                <p className="text-sm font-medium text-[#6e6e73]">
                  Account
                </p>

                <div className="mt-7 space-y-5">
                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-[#86868b]">
                      Name
                    </p>

                    <p className="mt-1 font-medium">{user.full_name}</p>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-[#86868b]">
                      Role
                    </p>

                    <p className="mt-1 font-medium capitalize">
                      {user.role.replace("_", " ")}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-[#86868b]">
                      Email
                    </p>

                    <p className="mt-1 font-medium">{user.email}</p>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-[0.12em] text-[#86868b]">
                      Account status
                    </p>

                    <p className="mt-1 font-medium">
                      {user.is_active ? "Active" : "Inactive"}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}