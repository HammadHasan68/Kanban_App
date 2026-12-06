"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail, Moon, Sun } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { ThemeMode } from "@/types/kanban";

type AuthMode = "signin" | "signup";

interface AuthFormProps {
  initialError?: string;
}

export default function AuthForm({ initialError = "" }: AuthFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [theme, setTheme] = useState<ThemeMode>("day");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError);
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const isNight = theme === "night";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Please enter your email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();

      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (signInError) {
          setError(signInError.message);
          return;
        }

        router.push("/");
        router.refresh();
        return;
      }

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/confirm`,
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        router.push("/");
        router.refresh();
        return;
      }

      setNotice(
        "Account created. Check your inbox to confirm your email before signing in."
      );
      setMode("signin");
    } catch {
      setError("Unable to reach authentication service. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      data-theme={theme}
      data-testid="auth-root"
      className="board-backdrop flex min-h-screen flex-col transition-colors"
    >
      <header className="mx-auto flex w-full max-w-[1640px] items-center justify-between px-5 py-4 sm:px-8">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-xl shadow-sm"
            style={{
              background:
                "linear-gradient(135deg, var(--accent-indigo) 0%, var(--accent-teal) 60%, var(--accent-coral) 100%)",
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect x="2.5" y="3" width="4" height="14" rx="1.2" fill="#FFFFFF" />
              <rect
                x="8"
                y="3"
                width="4"
                height="9.5"
                rx="1.2"
                fill="#FFFFFF"
                fillOpacity="0.9"
              />
              <rect
                x="13.5"
                y="3"
                width="4"
                height="12"
                rx="1.2"
                fill="#FFFFFF"
                fillOpacity="0.82"
              />
            </svg>
          </div>
          <div>
            <h1
              className="text-lg font-semibold tracking-tight"
              style={{ color: "var(--text-primary)" }}
            >
              Pulseboard
            </h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Delivery Workspace
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setTheme((prev) => (prev === "day" ? "night" : "day"))}
          aria-label={isNight ? "Switch to day mode" : "Switch to night mode"}
          aria-pressed={isNight}
          data-testid="theme-toggle"
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border-strong)",
            color: "var(--text-primary)",
            outlineColor: "var(--accent-indigo)",
          }}
        >
          {isNight ? (
            <>
              <Sun className="h-4 w-4" style={{ color: "var(--accent-coral)" }} />
              <span>Day Mode</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4" style={{ color: "var(--accent-indigo)" }} />
              <span>Night Mode</span>
            </>
          )}
        </button>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-12">
        <div
          className="w-full max-w-md overflow-hidden rounded-2xl border shadow-xl"
          style={{
            backgroundColor: "var(--bg-card)",
            borderColor: "var(--border-strong)",
          }}
        >
          <div
            className="h-1.5 w-full"
            style={{
              background:
                "linear-gradient(90deg, var(--accent-indigo) 0%, var(--accent-teal) 50%, var(--accent-coral) 100%)",
            }}
          />

          <div className="p-6 sm:p-8">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2
                  className="text-xl font-semibold tracking-tight"
                  style={{ color: "var(--text-primary)" }}
                >
                  {mode === "signin" ? "Sign in to your board" : "Create your account"}
                </h2>
                <p className="mt-1 text-xs" style={{ color: "var(--text-muted)" }}>
                  {mode === "signin"
                    ? "Access your five-column Kanban workspace."
                    : "Start with a pre-seeded five-column workspace."}
                </p>
              </div>
            </div>

            <div
              className="mt-5 grid grid-cols-2 gap-1 rounded-xl p-1"
              style={{ backgroundColor: "var(--bg-column)" }}
            >
              <button
                type="button"
                data-testid="auth-tab-signin"
                onClick={() => {
                  setMode("signin");
                  setError("");
                }}
                className="cursor-pointer rounded-lg py-2 text-xs font-semibold transition-all"
                style={{
                  backgroundColor:
                    mode === "signin" ? "var(--bg-card)" : "transparent",
                  color:
                    mode === "signin"
                      ? "var(--text-primary)"
                      : "var(--text-muted)",
                  boxShadow: mode === "signin" ? "var(--shadow-card)" : "none",
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                data-testid="auth-tab-signup"
                onClick={() => {
                  setMode("signup");
                  setError("");
                  setNotice("");
                }}
                className="cursor-pointer rounded-lg py-2 text-xs font-semibold transition-all"
                style={{
                  backgroundColor:
                    mode === "signup" ? "var(--bg-card)" : "transparent",
                  color:
                    mode === "signup"
                      ? "var(--text-primary)"
                      : "var(--text-muted)",
                  boxShadow: mode === "signup" ? "var(--shadow-card)" : "none",
                }}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
              <div>
                <label
                  htmlFor="auth-email-input"
                  className="block text-xs font-semibold uppercase tracking-wider"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Email
                </label>
                <div className="relative mt-1.5">
                  <Mail
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                    style={{ color: "var(--text-muted)" }}
                  />
                  <input
                    id="auth-email-input"
                    data-testid="auth-email-input"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border py-2.5 pr-3.5 pl-10 text-sm focus:outline-2"
                    style={{
                      backgroundColor: "var(--bg-input)",
                      borderColor: "var(--border-strong)",
                      color: "var(--text-primary)",
                      outlineColor: "var(--accent-indigo)",
                    }}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password-input"
                  className="block text-xs font-semibold uppercase tracking-wider"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <Lock
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                    style={{ color: "var(--text-muted)" }}
                  />
                  <input
                    id="auth-password-input"
                    data-testid="auth-password-input"
                    type="password"
                    autoComplete={
                      mode === "signin" ? "current-password" : "new-password"
                    }
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-xl border py-2.5 pr-3.5 pl-10 text-sm focus:outline-2"
                    style={{
                      backgroundColor: "var(--bg-input)",
                      borderColor: "var(--border-strong)",
                      color: "var(--text-primary)",
                      outlineColor: "var(--accent-indigo)",
                    }}
                  />
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  data-testid="auth-error"
                  className="rounded-lg px-3 py-2 text-xs font-medium"
                  style={{
                    backgroundColor: "var(--accent-coral-soft)",
                    color: "var(--accent-coral-text)",
                  }}
                >
                  {error}
                </p>
              )}

              {notice && (
                <p
                  role="status"
                  data-testid="auth-notice"
                  className="rounded-lg px-3 py-2 text-xs font-medium"
                  style={{
                    backgroundColor: "var(--accent-teal-soft)",
                    color: "var(--accent-teal-text)",
                  }}
                >
                  {notice}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                data-testid="auth-submit-btn"
                className="mt-1 cursor-pointer rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                style={{ backgroundColor: "var(--accent-indigo)" }}
              >
                {submitting
                  ? mode === "signin"
                    ? "Signing in..."
                    : "Creating account..."
                  : mode === "signin"
                    ? "Sign In"
                    : "Create Account"}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
