"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import AddCardModal from "@/components/AddCardModal";
import BoardHeader from "@/components/BoardHeader";
import { CardSurface } from "@/components/KanbanCard";
import KanbanColumn from "@/components/KanbanColumn";
import { INITIAL_COLUMNS } from "@/data/initialBoard";
import {
  addCard,
  computeChangedCardPositions,
  deleteCard,
  findColumnByCardId,
  moveCard,
  renameColumn,
  updateCard,
} from "@/lib/boardActions";
import { createClient as createBrowserSupabaseClient } from "@/lib/supabase/client";
import {
  persistCardMoves,
  persistColumnRename,
  persistCreateCard,
  persistDeleteCard,
  persistUpdateCard,
} from "@/lib/supabase/kanbanRepository";
import type { CardItem, Column, CreateCardInput, ThemeMode } from "@/types/kanban";

interface KanbanBoardProps {
  initialColumns?: Column[];
  userEmail?: string;
  enablePersistence?: boolean;
  onSignOut?: () => void | Promise<void>;
}

export default function KanbanBoard({
  initialColumns = INITIAL_COLUMNS,
  userEmail,
  enablePersistence = false,
  onSignOut,
}: KanbanBoardProps) {
  const [columns, setColumns] = useState<Column[]>(initialColumns);
  const [theme, setTheme] = useState<ThemeMode>("day");
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [composerColumnId, setComposerColumnId] = useState<string | null>(null);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const dragSnapshotRef = useRef<Column[] | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const columnsRef = useRef(columns);
  useEffect(() => {
    columnsRef.current = columns;
  }, [columns]);

  // Column-first collision detection prevents cross-column oscillation during onDragOver
  const collisionDetection: CollisionDetection = useCallback((args) => {
    const columnContainers = args.droppableContainers.filter((c) =>
      String(c.id).startsWith("col-")
    );

    let columnHits = pointerWithin({
      ...args,
      droppableContainers: columnContainers,
    });
    if (columnHits.length === 0) {
      columnHits = rectIntersection({
        ...args,
        droppableContainers: columnContainers,
      });
    }
    if (columnHits.length === 0) {
      return [];
    }

    const targetColumnId = String(columnHits[0].id);
    const targetColumn = columnsRef.current.find(
      (col) => col.id === targetColumnId
    );
    if (!targetColumn || targetColumn.cards.length === 0) {
      return [columnHits[0]];
    }

    const columnCardIds = new Set(targetColumn.cards.map((card) => card.id));
    const cardContainers = args.droppableContainers.filter(
      (c) => c.id !== args.active.id && columnCardIds.has(String(c.id))
    );

    if (cardContainers.length === 0) {
      return [columnHits[0]];
    }

    const cardHits = closestCenter({
      ...args,
      droppableContainers: cardContainers,
    });
    return cardHits.length > 0 ? [cardHits[0]] : [columnHits[0]];
  }, []);

  const totalCards = useMemo(
    () => columns.reduce((sum, col) => sum + col.cards.length, 0),
    [columns]
  );
  const completedTasks = useMemo(
    () => columns.find((col) => col.id === "col-done")?.cards.length ?? 0,
    [columns]
  );

  const suggestedAssignees = useMemo(() => {
    const unique = new Set<string>();
    for (const col of columns) {
      for (const card of col.cards) {
        unique.add(card.assignee);
      }
    }
    return Array.from(unique);
  }, [columns]);

  const activeCard: CardItem | null = useMemo(() => {
    if (!activeCardId) return null;
    for (const col of columns) {
      const found = col.cards.find((card) => card.id === activeCardId);
      if (found) return found;
    }
    return null;
  }, [activeCardId, columns]);

  const composerColumn = useMemo(
    () => columns.find((col) => col.id === composerColumnId) ?? null,
    [columns, composerColumnId]
  );
  const editingCard = useMemo(() => {
    if (!editingCardId) return null;
    for (const col of columns) {
      const card = col.cards.find((item) => item.id === editingCardId);
      if (card) return { column: col, card };
    }
    return null;
  }, [columns, editingCardId]);

  const handleDragStart = (event: DragStartEvent) => {
    dragSnapshotRef.current = columns;
    setActiveCardId(String(event.active.id));
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    setColumns((prev) => {
      const sourceCol = findColumnByCardId(prev, activeId);
      const targetCol =
        prev.find((col) => col.id === overId) ??
        findColumnByCardId(prev, overId);

      if (!sourceCol || !targetCol || sourceCol.id === targetCol.id) {
        return prev;
      }
      const next = moveCard(prev, activeId, overId);
      columnsRef.current = next;
      return next;
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveCardId(null);
    const snapshot = dragSnapshotRef.current;
    dragSnapshotRef.current = null;

    if (!over) {
      if (snapshot) {
        columnsRef.current = snapshot;
        setColumns(snapshot);
      }
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);
    const nextColumns =
      activeId !== overId
        ? moveCard(columnsRef.current, activeId, overId)
        : columnsRef.current;

    columnsRef.current = nextColumns;
    setColumns(nextColumns);

    if (enablePersistence && snapshot) {
      const changes = computeChangedCardPositions(snapshot, nextColumns);
      if (changes.length > 0) {
        setSyncError(null);
        const supabase = createBrowserSupabaseClient();
        void persistCardMoves(supabase, changes).catch((err) => {
          columnsRef.current = snapshot;
          setColumns(snapshot);
          setSyncError(
            err instanceof Error
              ? err.message
              : "Unable to save card movement."
          );
        });
      }
    }
  };

  const handleDragCancel = () => {
    if (dragSnapshotRef.current) {
      columnsRef.current = dragSnapshotRef.current;
      setColumns(dragSnapshotRef.current);
    }
    dragSnapshotRef.current = null;
    setActiveCardId(null);
  };

  const handleRenameColumn = (columnId: string, nextTitle: string) => {
    const trimmed = nextTitle.trim();
    if (!trimmed) return;

    const snapshot = columnsRef.current;
    const targetColumn = snapshot.find((col) => col.id === columnId);
    if (!targetColumn || targetColumn.title === trimmed) return;

    const next = renameColumn(snapshot, columnId, trimmed);
    columnsRef.current = next;
    setColumns(next);

    if (enablePersistence) {
      setSyncError(null);
      const supabase = createBrowserSupabaseClient();
      void persistColumnRename(supabase, targetColumn, trimmed).catch((err) => {
        columnsRef.current = snapshot;
        setColumns(snapshot);
        setSyncError(
          err instanceof Error ? err.message : "Unable to rename column."
        );
      });
    }
  };

  const handleCreateCard = async (input: CreateCardInput) => {
    if (!composerColumnId) return;

    const currentColumns = columnsRef.current;
    const targetColumn = currentColumns.find((col) => col.id === composerColumnId);
    if (!targetColumn) return;

    if (!enablePersistence) {
      const next = addCard(currentColumns, composerColumnId, input);
      columnsRef.current = next;
      setColumns(next);
      return;
    }

    setSyncError(null);
    const supabase = createBrowserSupabaseClient();
    const createdCard = await persistCreateCard(
      supabase,
      targetColumn,
      input,
      targetColumn.cards.length
    );

    setColumns((prev) => {
      const next = prev.map((col) =>
        col.id === composerColumnId
          ? { ...col, cards: [...col.cards, createdCard] }
          : col
      );
      columnsRef.current = next;
      return next;
    });
  };

  const handleDeleteCard = (columnId: string, cardId: string) => {
    const snapshot = columnsRef.current;
    const next = deleteCard(snapshot, columnId, cardId);
    columnsRef.current = next;
    setColumns(next);

    if (enablePersistence) {
      setSyncError(null);
      const supabase = createBrowserSupabaseClient();
      void persistDeleteCard(supabase, cardId).catch((err) => {
        columnsRef.current = snapshot;
        setColumns(snapshot);
        setSyncError(
          err instanceof Error ? err.message : "Unable to delete card."
        );
      });
    }
  };

  const handleEditCard = async (cardId: string, input: CreateCardInput) => {
    const snapshot = columnsRef.current;
    const column = findColumnByCardId(snapshot, cardId);
    if (!column) return;

    const next = updateCard(snapshot, column.id, cardId, input);
    columnsRef.current = next;
    setColumns(next);

    if (enablePersistence) {
      setSyncError(null);
      try {
        await persistUpdateCard(createBrowserSupabaseClient(), cardId, input);
      } catch (err) {
        columnsRef.current = snapshot;
        setColumns(snapshot);
        setSyncError(err instanceof Error ? err.message : "Unable to update card.");
        throw err;
      }
    }
  };

  const handleSignOut = async () => {
    if (onSignOut) {
      await onSignOut();
      return;
    }
    const supabase = createBrowserSupabaseClient();
    await supabase.auth.signOut();
  };

  return (
    <div
      data-theme={theme}
      data-testid="board-root"
      className="board-backdrop flex min-h-screen flex-col transition-colors"
    >
      <BoardHeader
        completedTasks={completedTasks}
        totalTasks={totalCards}
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === "day" ? "night" : "day"))
        }
        userEmail={userEmail}
        onSignOut={onSignOut || enablePersistence ? handleSignOut : undefined}
      />

      {syncError && (
        <div
          role="alert"
          data-testid="board-sync-error"
          className="mx-auto mt-3 flex w-full max-w-[1640px] items-center justify-between gap-4 px-4 sm:px-8"
        >
          <div
            className="flex w-full items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-medium"
            style={{
              backgroundColor: "var(--accent-coral-soft)",
              borderColor: "var(--accent-coral)",
              color: "var(--accent-coral-text)",
            }}
          >
            <span>{syncError}</span>
            <button
              type="button"
              onClick={() => setSyncError(null)}
              className="cursor-pointer font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto flex w-full max-w-[1640px] flex-1 flex-col px-4 py-6 sm:px-8">
        <DndContext
          id="kanban-dnd-context"
          sensors={sensors}
          collisionDetection={collisionDetection}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <div
            data-testid="columns-grid"
            className="flex flex-1 gap-4 overflow-x-auto pb-4 lg:grid lg:grid-cols-5 lg:overflow-x-visible"
          >
            {columns.map((column, index) => (
              <KanbanColumn
                key={column.id}
                column={column}
                index={index}
                onRename={handleRenameColumn}
                onOpenAddCard={setComposerColumnId}
                onDeleteCard={handleDeleteCard}
                onEditCard={setEditingCardId}
              />
            ))}
          </div>

          <DragOverlay dropAnimation={null}>
            {activeCard ? <CardSurface card={activeCard} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      </main>

      {composerColumn && (
        <AddCardModal
          columnTitle={composerColumn.title}
          suggestedAssignees={suggestedAssignees}
          onClose={() => setComposerColumnId(null)}
          onCreate={handleCreateCard}
        />
      )}

      {editingCard && (
        <AddCardModal
          key={editingCard.card.id}
          columnTitle={editingCard.column.title}
          suggestedAssignees={suggestedAssignees}
          card={editingCard.card}
          onClose={() => setEditingCardId(null)}
          onEdit={(input) => handleEditCard(editingCard.card.id, input)}
        />
      )}
    </div>
  );
}
