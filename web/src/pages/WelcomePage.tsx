import { Button } from "@nous-research/ui/ui/components/button";
import {
  ArrowRight,
  History,
  MessageSquare,
  Puzzle,
  Send,
  Sparkles,
} from "lucide-react";
import { Link, useNavigate } from "react-router";

const FEATURES = [
  {
    icon: MessageSquare,
    title: "Conversations",
    description: "Start fresh or pick up where you left off.",
    path: "/chat",
  },
  {
    icon: History,
    title: "Session history",
    description: "Keep your work organized and easy to revisit.",
    path: "/sessions",
  },
  {
    icon: Puzzle,
    title: "Your toolkit",
    description: "Bring models, skills, channels, and tools together.",
    path: "/skills",
  },
];

export default function WelcomePage() {
  const navigate = useNavigate();

  return (
    <section className="relative isolate flex min-h-full flex-1 items-center overflow-hidden rounded-[1.75rem] bg-background-base">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="welcome-ambient-orb welcome-ambient-orb-primary" />
        <div className="welcome-ambient-orb welcome-ambient-orb-accent" />
        <div className="welcome-dot-grid absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-br from-background-base/10 via-background-base/25 to-background-base/10" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-7xl px-5 py-10 sm:px-8 lg:px-12">
        <div className="grid items-center gap-10 md:grid-cols-[minmax(0,1.02fr)_minmax(20rem,0.98fr)] lg:gap-16">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3.5 py-2 text-sm font-medium text-primary">
              <Sparkles aria-hidden="true" className="h-4 w-4" />
              <span>Your AI workspace</span>
            </div>

            <h1 className="mt-6 text-4xl font-semibold leading-[1.04] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              <span className="welcome-hero-gradient inline-block">
                Your AI work,
              </span>
              <span className="welcome-hero-gradient mt-1 block">
                all in one place.
              </span>
            </h1>

            <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
              Chat with your assistant, return to your sessions, and bring the
              tools behind your workflow together.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button
                onClick={() => navigate("/chat")}
                prefix={<Sparkles />}
                suffix={<ArrowRight />}
                className="rounded-full px-6 py-3 font-sans text-sm font-semibold normal-case tracking-normal"
              >
                Start now
              </Button>
              <Button
                ghost
                onClick={() => navigate("/sessions")}
                className="rounded-full px-5 py-3 font-sans text-sm font-medium normal-case tracking-normal text-text-secondary hover:text-primary"
              >
                Explore sessions
              </Button>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[31rem] md:ml-auto">
            <div
              aria-hidden="true"
              className="welcome-preview-glow absolute -inset-5 rounded-[2.25rem]"
            />
            <div
              aria-hidden="true"
              className="welcome-floating-label absolute -right-2 top-7 z-20 hidden items-center gap-2 rounded-full bg-background-base/90 px-3.5 py-2 text-xs font-medium text-text-secondary shadow-lg backdrop-blur sm:flex"
            >
              <span className="h-2 w-2 rounded-full bg-success" />
              Your workspace is ready
            </div>

            <div
              aria-hidden="true"
              className="welcome-preview-card relative rounded-[1.6rem] bg-background-base/80 p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-3 px-1 pb-4">
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src="/logoeda.png"
                    alt=""
                    aria-hidden="true"
                    className="h-10 w-10 shrink-0 rounded-xl bg-primary/10 p-0.5 object-contain"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-foreground">
                      Agent EDA
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      Personal workspace
                    </span>
                  </span>
                </div>
                <span className="rounded-full bg-success/10 px-3 py-1 text-xs font-medium text-success">
                  Ready
                </span>
              </div>

              <div className="rounded-2xl bg-card p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                      Your assistant
                      <span className="font-normal text-muted-foreground">
                        · just now
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      Hi there. What would you like to work on today?
                    </p>
                  </div>
                </div>

                <div className="ml-auto mt-4 max-w-[86%] rounded-2xl rounded-br-md bg-primary px-4 py-3 text-sm leading-relaxed text-primary-foreground shadow-sm">
                  Help me organize my next project.
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {["Plan", "Research", "Create"].map((item) => (
                    <span
                      key={item}
                      className="rounded-full bg-background-base px-3 py-1.5 text-xs text-text-secondary"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {["Sessions", "Models", "Tools"].map((item) => (
                  <span
                    key={item}
                    className="rounded-lg bg-card/75 px-3 py-2 text-xs font-medium text-text-secondary"
                  >
                    {item}
                  </span>
                ))}
              </div>

              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-card/65 px-4 py-3">
                <span className="text-sm text-muted-foreground">
                  Ask anything...
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <Send className="h-4 w-4" />
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-3 lg:mt-14">
          {FEATURES.map(({ icon: Icon, title, description, path }) => (
            <Link
              key={title}
              to={path}
              className="group flex items-start gap-3 rounded-2xl bg-card/70 p-4 transition-colors hover:bg-card sm:p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon aria-hidden="true" className="h-4 w-4" />
              </span>
              <span className="min-w-0 pt-0.5">
                <span className="block text-sm font-semibold text-foreground">
                  {title}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {description}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
