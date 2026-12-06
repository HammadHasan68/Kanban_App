import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import {
  loadOrSeedBoard,
  persistCardMoves,
  persistColumnRename,
  persistCreateCard,
  persistDeleteCard,
} from "@/lib/supabase/kanbanRepository";

describe("kanbanRepository", () => {
  it("reports schema_missing when Postgres table does not exist", async () => {
    const mockClient = {
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          order: vi.fn().mockResolvedValue({
            data: null,
            error: {
              code: "PGRST205",
              message: "Could not find the table 'public.kanban_columns'",
            },
          }),
        })),
      })),
    } as unknown as SupabaseClient;

    const result = await loadOrSeedBoard(mockClient, "user-123");
    expect(result.status).toBe("schema_missing");
  });

  it("loads existing columns and maps ordered cards", async () => {
    const columnsSelect = {
      order: vi.fn().mockResolvedValue({
        data: [
          { id: 10, slot_key: "col-backlog", title: "Backlog", position: 0 },
          { id: 11, slot_key: "col-ready", title: "Ready", position: 1 },
        ],
        error: null,
      }),
    };

    const cardsSecondOrder = vi.fn().mockResolvedValue({
      data: [
        {
          id: 99,
          column_id: 10,
          title: "Wire RLS",
          details: "Restrict rows per user.",
          assignee: "Elena Vance",
          position: 0,
        },
      ],
      error: null,
    });

    const cardsSelect = {
      order: vi.fn(() => ({ order: cardsSecondOrder })),
    };

    const mockClient = {
      from: vi.fn((table: string) => {
        if (table === "kanban_columns") {
          return { select: vi.fn(() => columnsSelect) };
        }
        return { select: vi.fn(() => cardsSelect) };
      }),
    } as unknown as SupabaseClient;

    const result = await loadOrSeedBoard(mockClient, "user-123");
    expect(result).toEqual({
      status: "ready",
      columns: [
        {
          id: "col-backlog",
          dbId: 10,
          title: "Backlog",
          cards: [
            {
              id: "99",
              title: "Wire RLS",
              details: "Restrict rows per user.",
              assignee: "Elena Vance",
            },
          ],
        },
        {
          id: "col-ready",
          dbId: 11,
          title: "Ready",
          cards: [],
        },
      ],
    });
  });

  it("persists column rename, card creation, deletion, and moves", async () => {
    const eqMock = vi.fn().mockResolvedValue({ error: null });
    const updateMock = vi.fn(() => ({ eq: eqMock }));
    const deleteMock = vi.fn(() => ({ eq: eqMock }));
    const singleMock = vi.fn().mockResolvedValue({
      data: {
        id: 201,
        title: "New Task",
        details: "Details",
        assignee: "Marcus Chen",
      },
      error: null,
    });
    const insertSelectMock = vi.fn(() => ({ single: singleMock }));
    const insertMock = vi.fn(() => ({ select: insertSelectMock }));

    const mockClient = {
      from: vi.fn(() => ({
        update: updateMock,
        delete: deleteMock,
        insert: insertMock,
      })),
    } as unknown as SupabaseClient;

    await persistColumnRename(
      mockClient,
      { id: "col-backlog", dbId: 10, title: "Backlog", cards: [] },
      "  Inbox  "
    );
    expect(updateMock).toHaveBeenCalledWith({ title: "Inbox" });
    expect(eqMock).toHaveBeenCalledWith("id", 10);

    const created = await persistCreateCard(
      mockClient,
      { id: "col-backlog", dbId: 10, title: "Inbox", cards: [] },
      { title: " New Task ", details: " Details ", assignee: " Marcus Chen " },
      0
    );
    expect(created).toEqual({
      id: "201",
      title: "New Task",
      details: "Details",
      assignee: "Marcus Chen",
    });

    await persistDeleteCard(mockClient, "201");
    expect(eqMock).toHaveBeenCalledWith("id", 201);

    await persistCardMoves(mockClient, [
      { cardId: "201", columnId: "col-ready", columnDbId: 11, position: 0 },
    ]);
    expect(updateMock).toHaveBeenCalledWith({ column_id: 11, position: 0 });
  });
});
