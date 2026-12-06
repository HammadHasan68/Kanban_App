"use client";

import { useRouter } from "next/navigation";
import { Database, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface SchemaSetupNoticeProps {
  reason: string;
  detail: string;
}

export default function SchemaSetupNotice({
  reason,
  detail,
}: SchemaSetupNoticeProps) {
  const router = useRouter();

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <div
      data-testid="schema-setup-notice"
      className="board-backdrop flex min-h-screen items-center justify-center p-4"
    >
      <div
        className="w-full max-w-lg rounded-2xl border p-6 shadow-xl sm:p-8"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-strong)",
          color: "var(--text-primary)",
        }}
      >
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{
              backgroundColor: "var(--accent-indigo-soft)",
              color: "var(--accent-indigo-text)",
            }}
          >
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">
              Supabase Schema Setup Required
            </h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {reason}
            </p>
          </div>
        </div>

        <p
          className="mt-4 text-sm leading-relaxed"
          style={{ color: "var(--text-secondary)" }}
        >
          Open your Supabase Dashboard SQL Editor and run the schema script in{" "}
          <code className="font-mono text-xs font-semibold">
            supabase/schema.sql
          </code>
          , then refresh this page.
        </p>

        <pre
          className="mt-3 overflow-x-auto rounded-xl border p-3 font-mono text-xs"
          style={{
            backgroundColor: "var(--bg-column)",
            borderColor: "var(--border-subtle)",
            color: "var(--text-secondary)",
          }}
        >
          {detail}
        </pre>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => router.refresh()}
            className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: "var(--accent-indigo)" }}
          >
            Retry Connection
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold"
            style={{
              borderColor: "var(--border-strong)",
              color: "var(--text-primary)",
            }}
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
