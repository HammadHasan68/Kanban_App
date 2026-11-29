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
  deleteCard,
  findColumnByCardId,
  moveCard,
  renameColumn,
} from "@/lib/boardActions";
import type { CardItem, Column, CreateCardInput, ThemeMode } from "@/types/kanban";

export default function KanbanBoard() {
  const [columns, setColumns] = useState<Column[]>(INITIAL_COLUMNS);
  const [theme, setTheme] = useState<ThemeMode>("day");
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [composerColumnId, setComposerColumnId] = useState<string | null>(null);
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
      return moveCard(prev, activeId, overId);
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveCardId(null);
    dragSnapshotRef.current = null;

    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId !== overId) {
      setColumns((prev) => moveCard(prev, activeId, overId));
    }
  };

  const handleDragCancel = () => {
    if (dragSnapshotRef.current) {
      setColumns(dragSnapshotRef.current);
    }
    dragSnapshotRef.current = null;
    setActiveCardId(null);
  };

  const handleRenameColumn = (columnId: string, nextTitle: string) => {
    setColumns((prev) => renameColumn(prev, columnId, nextTitle));
  };

  const handleCreateCard = (input: CreateCardInput) => {
    if (!composerColumnId) return;
    setColumns((prev) => addCard(prev, composerColumnId, input));
  };

  const handleDeleteCard = (columnId: string, cardId: string) => {
    setColumns((prev) => deleteCard(prev, columnId, cardId));
  };

  return (
    <div
      data-theme={theme}
      data-testid="board-root"
      className="board-backdrop flex min-h-screen flex-col transition-colors"
    >
      <BoardHeader
        totalColumns={columns.length}
        totalCards={totalCards}
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === "day" ? "night" : "day"))
        }
      />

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
    </div>
  );
}
