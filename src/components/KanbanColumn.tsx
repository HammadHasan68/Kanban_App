"use client";

import { useEffect, useRef, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Pencil, Plus } from "lucide-react";
import KanbanCard from "@/components/KanbanCard";
import type { AccentTone } from "@/lib/boardActions";
import type { Column } from "@/types/kanban";

const COLUMN_ACCENTS: Record<
  AccentTone,
  { bar: string; pillBg: string; pillText: string }
> = {
  indigo: {
    bar: "var(--accent-indigo)",
    pillBg: "var(--accent-indigo-soft)",
    pillText: "var(--accent-indigo-text)",
  },
  teal: {
    bar: "var(--accent-teal)",
    pillBg: "var(--accent-teal-soft)",
    pillText: "var(--accent-teal-text)",
  },
  coral: {
    bar: "var(--accent-coral)",
    pillBg: "var(--accent-coral-soft)",
    pillText: "var(--accent-coral-text)",
  },
};

const TONE_ORDER: AccentTone[] = ["indigo", "teal", "coral", "indigo", "teal"];

interface KanbanColumnProps {
  column: Column;
  index: number;
  onRename: (columnId: string, nextTitle: string) => void;
  onOpenAddCard: (columnId: string) => void;
  onDeleteCard: (columnId: string, cardId: string) => void;
  onEditCard: (cardId: string) => void;
}

export default function KanbanColumn({
  column,
  index,
  onRename,
  onOpenAddCard,
  onDeleteCard,
  onEditCard,
}: KanbanColumnProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(column.title);
  const inputRef = useRef<HTMLInputElement>(null);

  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
    data: {
      type: "column",
      column,
    },
  });

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const startEditing = () => {
    setDraftTitle(column.title);
    setIsEditing(true);
  };

  const commitTitle = () => {
    onRename(column.id, draftTitle);
    setIsEditing(false);
  };

  const cancelEditing = () => {
    setDraftTitle(column.title);
    setIsEditing(false);
  };

  const accent = COLUMN_ACCENTS[TONE_ORDER[index % TONE_ORDER.length]];
  const cardIds = column.cards.map((c) => c.id);

  return (
    <section
      ref={setNodeRef}
      data-testid={`column-${column.id}`}
      data-column-id={column.id}
      aria-label={column.title}
      className="flex h-full min-h-[540px] w-[300px] shrink-0 flex-col overflow-hidden rounded-2xl border transition-colors lg:w-auto lg:min-w-0 lg:flex-1"
      style={{
        backgroundColor: "var(--bg-column)",
        borderColor: isOver ? accent.bar : "var(--border-subtle)",
      }}
    >
      <div className="h-1 w-full" style={{ backgroundColor: accent.bar }} />

      <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2.5">
        {isEditing ? (
          <input
            ref={inputRef}
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitTitle();
              } else if (e.key === "Escape") {
                e.preventDefault();
                cancelEditing();
              }
            }}
            maxLength={36}
            aria-label={`Rename column ${column.title}`}
            data-testid={`column-input-${column.id}`}
            className="w-full rounded-lg border px-2.5 py-1 text-sm font-semibold focus:outline-2"
            style={{
              backgroundColor: "var(--bg-input)",
              borderColor: accent.bar,
              color: "var(--text-primary)",
              outlineColor: accent.bar,
            }}
          />
        ) : (
          <button
            type="button"
            onClick={startEditing}
            data-testid={`column-title-${column.id}`}
            title="Click to rename column"
            className="group flex min-w-0 cursor-pointer items-center gap-1.5 rounded-lg px-1.5 py-1 text-left transition-colors hover:opacity-85 focus-visible:outline-2"
            style={{
              color: "var(--text-primary)",
              outlineColor: accent.bar,
            }}
          >
            <h2 className="truncate text-sm font-semibold tracking-tight">
              {column.title}
            </h2>
            <Pencil
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-65 group-focus-visible:opacity-65"
              style={{ color: "var(--text-muted)" }}
            />
          </button>
        )}

        <span
          data-testid={`column-count-${column.id}`}
          className="shrink-0 rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold"
          style={{
            backgroundColor: accent.pillBg,
            color: accent.pillText,
          }}
        >
          {column.cards.length}
        </span>
      </div>

      <div
        data-testid={`column-dropzone-${column.id}`}
        className="flex flex-1 flex-col gap-3 overflow-y-auto px-3.5 py-2"
      >
        <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
          {column.cards.length > 0 ? (
            column.cards.map((card) => (
              <KanbanCard
                key={card.id}
                card={card}
                onDelete={(cardId) => onDeleteCard(column.id, cardId)}
                onEdit={onEditCard}
              />
            ))
          ) : (
            <div
              className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed px-4 py-10 text-center"
              style={{
                borderColor: isOver ? accent.bar : "var(--border-strong)",
                color: "var(--text-muted)",
              }}
            >
              <p className="text-xs font-medium">No cards yet</p>
              <p className="mt-1 text-[11px]">
                Drop a card here or add one below
              </p>
            </div>
          )}
        </SortableContext>
      </div>

      <div
        className="border-t p-3"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <button
          type="button"
          onClick={() => onOpenAddCard(column.id)}
          data-testid={`add-card-btn-${column.id}`}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed py-2 text-xs font-semibold transition-all hover:border-solid focus-visible:outline-2"
          style={{
            borderColor: "var(--border-strong)",
            color: "var(--text-secondary)",
            backgroundColor: "transparent",
            outlineColor: accent.bar,
          }}
        >
          <Plus className="h-3.5 w-3.5" style={{ color: accent.bar }} />
          <span>Add card</span>
        </button>
      </div>
    </section>
  );
}
