import Link from "next/link";

function Container({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-6xl px-4">{children}</div>;
}

function Feature({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2 text-sm text-slate-600">
      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
      <span>{children}</span>
    </li>
  );
}

export default function PricingPage() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/70 backdrop-blur">
        <Container>
          <div className="flex items-center justify-between py-3">
            <Link href="/" className="text-sm font-semibold text-slate-900">
              Nat 5 Maths Tutor
            </Link>
            <nav className="flex items-center gap-2">
              <Link
                href="/"
                className="rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
              >
                Home
              </Link>
              <Link
                href="/login"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50"
              >
                Log in
              </Link>
            </nav>
          </div>
        </Container>
      </header>

      <section className="py-14">
        <Container>
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">
              Simple pricing
            </h1>
            <p className="mt-3 text-base text-slate-600">
              One plan. No nonsense. Built for Nat 5 students who need step-by-step support.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-2 lg:items-stretch">
            {/* Main plan */}
            <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-[0_20px_60px_rgba(2,6,23,0.08)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-slate-700">Student Plan</div>
                  <div className="mt-1 text-3xl font-extrabold text-slate-900">
                    £12.99<span className="text-base font-semibold text-slate-500">/month</span>
                  </div>
                  <div className="mt-2 text-sm text-slate-600">
                    Includes learning + testing + progress tracking.
                  </div>
                </div>

                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 border border-blue-100">
                  Best value
                </span>
              </div>

              <ul className="mt-6 space-y-3">
                <Feature>All Nat 5 units and topics</Feature>
                <Feature>Learn mode: micro-step tutoring</Feature>
                <Feature>Test mode: 5-question practice sets</Feature>
                <Feature>Progress dashboard</Feature>
                <Feature>Daily usage limits (keeps quality + costs stable)</Feature>
              </ul>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/login"
                  className="rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Start now
                </Link>
                <Link
                  href="/"
                  className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                >
                  Back to home
                </Link>
              </div>

              <div className="mt-4 text-xs text-slate-500">
                Payments not enabled yet. This page is ready for Stripe once you connect it.
              </div>
            </div>

            {/* FAQ */}
            <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-[0_16px_40px_rgba(2,6,23,0.06)]">
              <div className="text-base font-semibold text-slate-900">FAQ</div>

              <div className="mt-5 space-y-5">
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    Is this aligned to Nat 5?
                  </div>
                  <div className="mt-1 text-sm text-slate-600">
                    Yes—topics follow the Nat 5 skill list, and learning content is controlled by the admin.
                  </div>
                </div>

                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    Does it replace a tutor?
                  </div>
                  <div className="mt-1 text-sm text-slate-600">
                    For many students, it can reduce the need for tutoring by providing consistent, step-by-step practice.
                  </div>
                </div>

                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    Why daily limits?
                  </div>
                  <div className="mt-1 text-sm text-slate-600">
                    Limits keep responses fast and reliable, and prevent costs from exploding. It also encourages steady daily practice.
                  </div>
                </div>

                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    Can parents track progress?
                  </div>
                  <div className="mt-1 text-sm text-slate-600">
                    Students have a unit progress dashboard. Parent reporting can be added later (weekly summary).
                  </div>
                </div>
              </div>

              <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <div className="text-sm font-semibold text-slate-900">Next upgrade</div>
                <div className="mt-1 text-sm text-slate-600">
                  Stripe subscriptions + free trial gating. Then you can sell immediately.
                </div>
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
              <Link className="hover:text-slate-700" href="/">
                Home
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