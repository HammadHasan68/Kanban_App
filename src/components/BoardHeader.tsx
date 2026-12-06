"use client";

import { LogOut, Moon, Sun } from "lucide-react";
import type { ThemeMode } from "@/types/kanban";

interface BoardHeaderProps {
  totalColumns: number;
  totalCards: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
  userEmail?: string;
  onSignOut?: () => void;
}

export default function BoardHeader({
  totalColumns,
  totalCards,
  theme,
  onToggleTheme,
  userEmail,
  onSignOut,
}: BoardHeaderProps) {
  const isNight = theme === "night";

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-md transition-colors"
      style={{
        backgroundColor: "var(--bg-header)",
        borderColor: "var(--border-subtle)",
      }}
    >
      <div className="mx-auto flex max-w-[1640px] items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        <div className="flex items-center gap-3.5">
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
              <rect x="8" y="3" width="4" height="9.5" rx="1.2" fill="#FFFFFF" fillOpacity="0.9" />
              <rect x="13.5" y="3" width="4" height="12" rx="1.2" fill="#FFFFFF" fillOpacity="0.82" />
            </svg>
          </div>

          <div>
            <div className="flex items-center gap-2.5">
              <h1
                className="text-lg font-semibold tracking-tight sm:text-xl"
                style={{ color: "var(--text-primary)" }}
              >
                Pulseboard
              </h1>
              <span
                className="hidden rounded-full px-2.5 py-0.5 text-xs font-medium sm:inline-flex"
                style={{
                  backgroundColor: "var(--accent-indigo-soft)",
                  color: "var(--accent-indigo-text)",
                }}
              >
                Delivery Workspace
              </span>
            </div>
            <p
              className="text-xs sm:text-sm"
              style={{ color: "var(--text-muted)" }}
            >
              Click any column title to rename. Drag cards across stages.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            className="hidden items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium md:flex"
            style={{
              backgroundColor: "var(--bg-card)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-secondary)",
            }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: "var(--accent-teal)" }}
            />
            <span>{totalColumns} columns</span>
            <span aria-hidden="true" style={{ color: "var(--border-strong)" }}>
              /
            </span>
            <span data-testid="total-cards-count">{totalCards} cards</span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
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

          {onSignOut && (
            <div className="flex items-center gap-2">
              {userEmail && (
                <span
                  data-testid="user-email"
                  className="hidden max-w-[180px] truncate rounded-full border px-3 py-1.5 text-xs font-medium lg:inline-block"
                  style={{
                    backgroundColor: "var(--bg-card)",
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {userEmail}
                </span>
              )}
              <button
                type="button"
                onClick={onSignOut}
                data-testid="sign-out-btn"
                aria-label="Sign out"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  backgroundColor: "var(--bg-card)",
                  borderColor: "var(--border-strong)",
                  color: "var(--text-primary)",
                  outlineColor: "var(--accent-coral)",
                }}
              >
                <LogOut className="h-3.5 w-3.5" style={{ color: "var(--accent-coral)" }} />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
