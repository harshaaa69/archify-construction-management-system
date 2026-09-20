"use client";

import { useRouter } from "next/navigation";

import { clearSession } from "@/lib/auth-storage";
import { User } from "@/types/auth";

interface TopbarProps {
  user: User;
}

export default function Topbar({ user }: TopbarProps) {
  const router = useRouter();

  function handleLogout() {
    clearSession();
    router.replace("/login");
  }

  return (
    <header className="flex h-20 items-center justify-between border-b border-black/5 bg-white/80 px-6 backdrop-blur-xl lg:px-10">
      <div>
        <p className="text-sm text-[#6e6e73]">Welcome back</p>
        <p className="font-semibold text-[#1d1d1f]">{user.full_name}</p>
      </div>

      <div className="flex items-center gap-4">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium text-[#1d1d1f]">
            {user.email}
          </p>

          <p className="text-xs capitalize text-[#86868b]">
            {user.role.replace("_", " ")}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-medium transition hover:bg-[#f5f5f7]"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}