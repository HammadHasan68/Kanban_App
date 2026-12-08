import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import BoardShell from "@/components/BoardShell";
import SchemaSetupNotice from "@/components/SchemaSetupNotice";
import { createClient } from "@/lib/supabase/server";
import { loadOrSeedBoard } from "@/lib/supabase/kanbanRepository";

function BoardLoadingFallback() {
  return (
    <div className="board-backdrop flex min-h-screen flex-col">
      <div
        className="h-16 border-b"
        style={{
          backgroundColor: "var(--bg-header)",
          borderColor: "var(--border-subtle)",
        }}
      />
      <div className="mx-auto grid w-full max-w-[1640px] flex-1 grid-cols-1 gap-4 px-4 py-6 sm:px-8 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="min-h-[540px] animate-pulse rounded-2xl border"
            style={{
              backgroundColor: "var(--bg-column)",
              borderColor: "var(--border-subtle)",
            }}
          />
        ))}
      </div>
    </div>
  );
}

async function AuthenticatedBoard() {
  // The authenticated board is request-specific; defer it outside prerendering.
  await connection();

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;

  if (!userId) {
    redirect("/login");
  }

  const emailClaim =
    typeof claimsData?.claims?.email === "string"
      ? claimsData.claims.email
      : undefined;

  const result = await loadOrSeedBoard(supabase, userId);

  if (result.status === "schema_missing") {
    return (
      <SchemaSetupNotice
        reason="Database tables have not been created in your Supabase project yet."
        detail={result.message}
      />
    );
  }

  if (result.status === "error") {
    return (
      <SchemaSetupNotice
        reason="Unable to load your Kanban board from Supabase."
        detail={result.message}
      />
    );
  }

  return (
    <BoardShell
      initialColumns={result.columns}
      userEmail={emailClaim}
    />
  );
}

export default function Home() {
  return (
    <Suspense fallback={<BoardLoadingFallback />}>
      <AuthenticatedBoard />
    </Suspense>
  );
}
