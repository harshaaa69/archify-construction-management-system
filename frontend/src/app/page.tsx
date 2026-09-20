import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f5f5f7] text-[#1d1d1f]">
      <header className="fixed left-0 right-0 top-0 z-50 border-b border-black/5 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-8">
          <Link href="/" className="text-xl font-semibold tracking-tight">
            ARCHIFY
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-[#424245] md:flex">
            <a href="#platform" className="transition hover:text-black">
              Platform
            </a>
            <a href="#intelligence" className="transition hover:text-black">
              Intelligence
            </a>
            <a href="#management" className="transition hover:text-black">
              Management
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-full px-4 py-2 text-sm font-medium transition hover:bg-black/5"
            >
              Sign in
            </Link>

            <Link
              href="/register"
              className="rounded-full bg-[#1d1d1f] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-black"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      <section className="flex min-h-screen items-center justify-center px-6 pb-20 pt-28 text-center">
        <div className="mx-auto max-w-5xl">
          <p className="mb-6 text-sm font-semibold uppercase tracking-[0.22em] text-[#6e6e73]">
            Construction Management System
          </p>

          <h1 className="text-5xl font-semibold tracking-[-0.05em] sm:text-7xl lg:text-8xl">
            Build with clarity.
            <br />
            Manage with intelligence.
          </h1>

          <p className="mx-auto mt-8 max-w-2xl text-lg leading-8 text-[#6e6e73] sm:text-xl">
            Manage projects, people, materials, budgets and progress through
            one connected construction platform.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/register"
              className="rounded-full bg-[#0071e3] px-7 py-3.5 font-medium text-white transition hover:bg-[#0077ed]"
            >
              Start with ARCHIFY
            </Link>

            <Link
              href="/login"
              className="rounded-full border border-black/10 bg-white px-7 py-3.5 font-medium transition hover:bg-black/[0.03]"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>

      <section id="platform" className="px-6 py-24">
        <div className="mx-auto max-w-7xl rounded-[2.5rem] bg-black px-8 py-20 text-white sm:px-14 lg:px-20">
          <p className="text-sm font-medium text-white/60">
            Complete project visibility
          </p>

          <h2 className="mt-4 max-w-4xl text-4xl font-semibold tracking-[-0.04em] sm:text-6xl">
            Every stakeholder. Every update. One platform.
          </h2>

          <p className="mt-8 max-w-2xl text-lg leading-8 text-white/60">
            Clients, architects, engineers, contractors and workers can manage
            their responsibilities through dedicated project workflows.
          </p>
        </div>
      </section>

      <section id="intelligence" className="px-6 py-24">
        <div className="mx-auto grid max-w-7xl gap-6 lg:grid-cols-3">
          <article className="rounded-[2rem] bg-white p-8 shadow-sm">
            <p className="text-sm font-medium text-[#6e6e73]">
              Cost Prediction
            </p>
            <h3 className="mt-4 text-3xl font-semibold tracking-tight">
              Plan budgets using project data.
            </h3>
          </article>

          <article className="rounded-[2rem] bg-white p-8 shadow-sm">
            <p className="text-sm font-medium text-[#6e6e73]">
              Delay Risk
            </p>
            <h3 className="mt-4 text-3xl font-semibold tracking-tight">
              Identify project risk before delays grow.
            </h3>
          </article>

          <article className="rounded-[2rem] bg-white p-8 shadow-sm">
            <p className="text-sm font-medium text-[#6e6e73]">
              Material Estimation
            </p>
            <h3 className="mt-4 text-3xl font-semibold tracking-tight">
              Estimate material requirements intelligently.
            </h3>
          </article>
        </div>
      </section>

      <section id="management" className="px-6 py-24 text-center">
        <div className="mx-auto max-w-4xl">
          <p className="text-sm font-medium text-[#6e6e73]">
            Construction operations
          </p>

          <h2 className="mt-4 text-4xl font-semibold tracking-[-0.04em] sm:text-6xl">
            From planning to completion.
          </h2>

          <p className="mx-auto mt-7 max-w-2xl text-lg leading-8 text-[#6e6e73]">
            Track building plans, milestones, workforce, wages, materials,
            consultations, notifications and project performance.
          </p>
        </div>
      </section>

      <footer className="border-t border-black/5 px-6 py-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between text-sm text-[#6e6e73]">
          <span>ARCHIFY</span>
          <span>Construction Management System</span>
        </div>
      </footer>
    </main>
  );
}