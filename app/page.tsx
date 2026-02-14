import Link from "next/link";

function Container({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-6xl px-4">{children}</div>;
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
      {children}
    </span>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/70 backdrop-blur">
        <Container>
          <div className="flex items-center justify-between py-3">
            <Link href="/" className="text-sm font-semibold text-slate-900">
              Nat 5 Maths Tutor
            </Link>

            <nav className="flex items-center gap-2">
              <Link
                href="/pricing"
                className="rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
              >
                Pricing
              </Link>
              <Link
                href="/login"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50"
              >
                Log in
              </Link>
              <Link
                href="/login"
                className="rounded-xl bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Start
              </Link>
            </nav>
          </div>
        </Container>
      </header>

      {/* Hero */}
      <section className="pt-14 pb-10">
        <Container>
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div className="space-y-5">
              <Pill>Designed for students who struggle</Pill>

              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
                Nat 5 Maths, taught step-by-step.
              </h1>

              <p className="text-base text-slate-600 sm:text-lg">
                Students pick a unit, choose a topic, then learn in tiny steps with a chat tutor.
                After learning, they take a short test. Progress updates automatically.
              </p>

              <div className="flex flex-wrap gap-3">
                <Link
                  href="/login"
                  className="rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Start learning
                </Link>
                <Link
                  href="/pricing"
                  className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                >
                  View pricing
                </Link>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <Pill>Units → Topics</Pill>
                <Pill>Learn + Test</Pill>
                <Pill>Progress dashboard</Pill>
                <Pill>Daily limits built-in</Pill>
              </div>
            </div>

            {/* Mock UI card */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_20px_60px_rgba(2,6,23,0.10)]">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-slate-900">Student Dashboard</div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  Unit progress
                </span>
              </div>

              <div className="mt-5 grid gap-3">
                {[
                  { title: "Number", pct: 35 },
                  { title: "Algebra", pct: 10 },
                  { title: "Geometry", pct: 0 },
                  { title: "Trigonometry", pct: 60 },
                ].map((u) => (
                  <div key={u.title} className="rounded-2xl border border-slate-200 p-4">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-semibold text-slate-900">{u.title}</div>
                      <div className="text-xs font-medium text-slate-600">{u.pct}%</div>
                    </div>
                    <div className="mt-3 h-2 w-full rounded-full bg-slate-200">
                      <div
                        className="h-2 rounded-full bg-blue-600"
                        style={{ width: `${u.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-2xl bg-slate-50 p-4">
                <div className="text-xs font-semibold text-slate-700">AI Tutor</div>
                <div className="mt-2 space-y-2 text-sm text-slate-700">
                  <div className="rounded-2xl bg-white p-3 border border-slate-200">
                    A surd is a square root that doesn’t simplify to a whole number.
                    <br />
                    What is √9?
                  </div>
                  <div className="flex justify-end">
                    <div className="rounded-2xl bg-blue-600 p-3 text-white">3</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Container>
      </section>

      {/* Features */}
      <section className="py-12">
        <Container>
          <div className="grid gap-4 lg:grid-cols-3">
            {[
              {
                title: "Simple, guided teaching",
                desc: "One tiny step at a time. One question at a time. No walls of text.",
              },
              {
                title: "Instant practice",
                desc: "Generate a short test for any topic and get clear feedback.",
              },
              {
                title: "Progress that makes sense",
                desc: "Track learning by engagement and completion—ideal for struggling students.",
              },
            ].map((f) => (
              <div
                key={f.title}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_16px_40px_rgba(2,6,23,0.06)]"
              >
                <div className="text-base font-semibold text-slate-900">{f.title}</div>
                <div className="mt-2 text-sm text-slate-600">{f.desc}</div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* CTA */}
      <section className="py-14">
        <Container>
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-[0_20px_60px_rgba(2,6,23,0.08)]">
            <div className="grid gap-6 lg:grid-cols-2 lg:items-center">
              <div>
                <div className="text-2xl font-extrabold text-slate-900">
                  Ready to start?
                </div>
                <div className="mt-2 text-sm text-slate-600">
                  Pick a unit, choose a topic, learn in small steps, then test.
                </div>
              </div>
              <div className="flex flex-wrap gap-3 lg:justify-end">
                <Link
                  href="/pricing"
                  className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                >
                  Pricing
                </Link>
                <Link
                  href="/login"
                  className="rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Start learning
                </Link>
              </div>
            </div>
          </div>
        </Container>
      </section>

      <footer className="border-t border-slate-200 py-8">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
            <div>© {new Date().getFullYear()} Nat 5 Maths Tutor</div>
            <div className="flex gap-4">
              <Link className="hover:text-slate-700" href="/pricing">
                Pricing
              </Link>
              <Link className="hover:text-slate-700" href="/login">
                Log in
              </Link>
            </div>
          </div>
        </Container>
      </footer>
    </div>
  );
}