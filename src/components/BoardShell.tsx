"use client";

import { useRouter } from "next/navigation";
import KanbanBoard from "@/components/KanbanBoard";
import { createClient } from "@/lib/supabase/client";
import type { Column } from "@/types/kanban";

interface BoardShellProps {
  initialColumns: Column[];
  userEmail?: string;
}

export default function BoardShell({
  initialColumns,
  userEmail,
}: BoardShellProps) {
  const router = useRouter();

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <KanbanBoard
      initialColumns={initialColumns}
      userEmail={userEmail}
      enablePersistence
      onSignOut={handleSignOut}
    />
  );
}
