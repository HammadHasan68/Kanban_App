import type { SupabaseClient } from "@supabase/supabase-js";
import { INITIAL_COLUMNS } from "@/data/initialBoard";
import type { CardPositionChange } from "@/lib/boardActions";
import type { CardItem, Column, CreateCardInput } from "@/types/kanban";

interface DbColumnRow {
  id: number;
  slot_key: string;
  title: string;
  position: number;
}

interface DbCardRow {
  id: number;
  column_id: number;
  title: string;
  details: string;
  assignee: string;
  position: number;
}

export type LoadBoardResult =
  | { status: "ready"; columns: Column[] }
  | { status: "schema_missing"; message: string }
  | { status: "error"; message: string };

function isMissingTableError(error: { code?: string; message?: string }) {
  return (
    error.code === "PGRST205" ||
    error.code === "42P01" ||
    (error.message?.includes("Could not find the table") ?? false)
  );
}

function mapRowsToColumns(
  colRows: DbColumnRow[],
  cardRows: DbCardRow[]
): Column[] {
  const cardsByColumnId = new Map<number, CardItem[]>();

  for (const row of cardRows) {
    const list = cardsByColumnId.get(row.column_id) ?? [];
    list.push({
      id: String(row.id),
      title: row.title,
      details: row.details,
      assignee: row.assignee,
    });
    cardsByColumnId.set(row.column_id, list);
  }

  return colRows.map((col) => ({
    id: col.slot_key,
    dbId: col.id,
    title: col.title,
    cards: cardsByColumnId.get(col.id) ?? [],
  }));
}

/**
 * Loads the signed-in user's five columns and cards from Supabase.
 * Seeds the default columns on a user's first visit and sample cards on an empty board.
 */
export async function loadOrSeedBoard(
  supabase: SupabaseClient,
  userId: string
): Promise<LoadBoardResult> {
  const { data: existingCols, error: colError } = await supabase
    .from("kanban_columns")
    .select("id, slot_key, title, position")
    .order("position", { ascending: true });

  if (colError) {
    if (isMissingTableError(colError)) {
      return { status: "schema_missing", message: colError.message };
    }
    return { status: "error", message: colError.message };
  }

  let columns = (existingCols ?? []) as DbColumnRow[];

  if (columns.length === 0) {
    const seedColumns = INITIAL_COLUMNS.map((col, index) => ({
      user_id: userId,
      slot_key: col.id,
      title: col.title,
      position: index,
    }));

    const { error: insertColError } = await supabase
      .from("kanban_columns")
      .upsert(seedColumns, {
        onConflict: "user_id,slot_key",
        ignoreDuplicates: true,
      });

    if (insertColError) {
      return { status: "error", message: insertColError.message };
    }

    const { data: refetchedCols, error: refetchError } = await supabase
      .from("kanban_columns")
      .select("id, slot_key, title, position")
      .order("position", { ascending: true });

    if (refetchError) {
      return { status: "error", message: refetchError.message };
    }

    columns = (refetchedCols ?? []) as DbColumnRow[];

  }

  let { data: cardRows, error: cardError } = await supabase
    .from("kanban_cards")
    .select("id, column_id, title, details, assignee, position")
    .order("position", { ascending: true })
    .order("id", { ascending: true });

  if (cardError) {
    return { status: "error", message: cardError.message };
  }

  if ((cardRows ?? []).length === 0 && columns.length > 0) {
    const colIdBySlot = new Map(columns.map((c) => [c.slot_key, c.id]));
    const seedCards = INITIAL_COLUMNS.flatMap((col) => {
      const dbColumnId = colIdBySlot.get(col.id);
      if (!dbColumnId) return [];
      return col.cards.map((card, cardIndex) => ({
        user_id: userId,
        column_id: dbColumnId,
        title: card.title,
        details: card.details,
        assignee: card.assignee,
        position: cardIndex,
      }));
    });

    if (seedCards.length > 0) {
      const { data: seededCards, error: seedCardsError } = await supabase
        .from("kanban_cards")
        .insert(seedCards)
        .select("id, column_id, title, details, assignee, position");

      if (seedCardsError) {
        return { status: "error", message: seedCardsError.message };
      }

      cardRows = seededCards;
    }
  }

  return {
    status: "ready",
    columns: mapRowsToColumns(columns, (cardRows ?? []) as DbCardRow[]),
  };
}

export async function persistColumnRename(
  supabase: SupabaseClient,
  column: Column,
  nextTitle: string
): Promise<void> {
  const trimmed = nextTitle.trim();
  if (!trimmed) return;

  const query = column.dbId
    ? supabase
        .from("kanban_columns")
        .update({ title: trimmed })
        .eq("id", column.dbId)
    : supabase
        .from("kanban_columns")
        .update({ title: trimmed })
        .eq("slot_key", column.id);

  const { error } = await query;
  if (error) {
    throw new Error(error.message);
  }
}

export async function persistCreateCard(
  supabase: SupabaseClient,
  column: Column,
  input: CreateCardInput,
  position: number
): Promise<CardItem> {
  if (!column.dbId) {
    throw new Error("Column database identifier is missing.");
  }

  const title = input.title.trim();
  const details = input.details.trim();
  const assignee = input.assignee.trim();

  const { data, error } = await supabase
    .from("kanban_cards")
    .insert({
      column_id: column.dbId,
      title,
      details,
      assignee,
      position,
    })
    .select("id, title, details, assignee")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to create card.");
  }

  return {
    id: String(data.id),
    title: data.title,
    details: data.details,
    assignee: data.assignee,
  };
}

export async function persistDeleteCard(
  supabase: SupabaseClient,
  cardId: string
): Promise<void> {
  const numericId = Number(cardId);
  if (!Number.isInteger(numericId)) {
    throw new Error("Invalid card identifier.");
  }

  const { error } = await supabase
    .from("kanban_cards")
    .delete()
    .eq("id", numericId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function persistUpdateCard(
  supabase: SupabaseClient,
  cardId: string,
  input: CreateCardInput
): Promise<void> {
  const numericId = Number(cardId);
  if (!Number.isInteger(numericId)) {
    throw new Error("Invalid card identifier.");
  }

  const { error } = await supabase
    .from("kanban_cards")
    .update({
      title: input.title.trim(),
      details: input.details.trim(),
      assignee: input.assignee.trim(),
    })
    .eq("id", numericId);

  if (error) throw new Error(error.message);
}

export async function persistCardMoves(
  supabase: SupabaseClient,
  changes: CardPositionChange[]
): Promise<void> {
  if (changes.length === 0) return;

  const results = await Promise.all(
    changes.map((change) => {
      const numericId = Number(change.cardId);
      if (!Number.isInteger(numericId) || !change.columnDbId) {
        return Promise.resolve({
          error: { message: "Missing card or column identifier for move." },
        });
      }

      return supabase
        .from("kanban_cards")
        .update({
          column_id: change.columnDbId,
          position: change.position,
        })
        .eq("id", numericId);
    })
  );

  const firstError = results.find((res) => res.error)?.error;
  if (firstError) {
    throw new Error(firstError.message);
  }
}
