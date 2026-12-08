"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Pencil, Trash2 } from "lucide-react";
import {
  getAssigneeTone,
  getInitials,
  type AccentTone,
} from "@/lib/boardActions";
import type { CardItem } from "@/types/kanban";

const TONE_STYLES: Record<
  AccentTone,
  { badgeBg: string; badgeText: string; pillBg: string }
> = {
  indigo: {
    badgeBg: "var(--accent-indigo)",
    badgeText: "var(--accent-indigo-text)",
    pillBg: "var(--accent-indigo-soft)",
  },
  teal: {
    badgeBg: "var(--accent-teal)",
    badgeText: "var(--accent-teal-text)",
    pillBg: "var(--accent-teal-soft)",
  },
  coral: {
    badgeBg: "var(--accent-coral)",
    badgeText: "var(--accent-coral-text)",
    pillBg: "var(--accent-coral-soft)",
  },
};

interface CardSurfaceProps {
  card: CardItem;
  isOverlay?: boolean;
  onDelete?: () => void;
  onEdit?: () => void;
}

export function CardSurface({ card, isOverlay = false, onDelete, onEdit }: CardSurfaceProps) {
  const tone = TONE_STYLES[getAssigneeTone(card.assignee)];
  const initials = getInitials(card.assignee);

  return (
    <article
      data-testid={isOverlay ? undefined : `card-${card.id}`}
      data-card-id={card.id}
      className={`group relative rounded-xl border p-4 transition-all duration-150 ${
        isOverlay
          ? "rotate-[1.25deg] scale-[1.02] cursor-grabbing"
          : "cursor-grab hover:-translate-y-0.5 active:cursor-grabbing"
      }`}
      style={{
        backgroundColor: "var(--bg-card)",
        borderColor: isOverlay ? "var(--accent-indigo)" : "var(--border-subtle)",
        boxShadow: isOverlay ? "var(--shadow-drag)" : "var(--shadow-card)",
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <GripVertical
            aria-hidden="true"
            className="mt-0.5 h-4 w-4 shrink-0 opacity-40 transition-opacity group-hover:opacity-80"
            style={{ color: "var(--text-muted)" }}
          />
          <h3
            className="text-sm font-semibold leading-snug break-words"
            style={{ color: "var(--text-primary)" }}
          >
            {card.title}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {onEdit && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onEdit(); }}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label={`Edit card ${card.title}`}
              data-testid={`edit-card-${card.id}`}
              className="cursor-pointer rounded-lg p-1.5 opacity-70 transition-all hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 sm:opacity-0 sm:group-hover:opacity-100"
              style={{ color: "var(--accent-indigo)" }}
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label={`Delete card ${card.title}`}
              data-testid={`delete-card-${card.id}`}
              className="shrink-0 cursor-pointer rounded-lg p-1.5 opacity-70 transition-all hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 sm:opacity-0 sm:group-hover:opacity-100"
              style={{
                color: "var(--accent-coral)",
                backgroundColor: "transparent",
                outlineColor: "var(--accent-coral)",
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {card.details && (
        <p
          className="mt-2 pl-6 text-xs leading-relaxed break-words"
          style={{ color: "var(--text-secondary)" }}
        >
          {card.details}
        </p>
      )}

      <div className="mt-3.5 flex items-center justify-between pl-6">
        <div
          className="inline-flex items-center gap-2 rounded-full py-1 pr-2.5 pl-1 text-xs font-medium"
          style={{
            backgroundColor: tone.pillBg,
            color: tone.badgeText,
          }}
        >
          <span
            className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
            style={{ backgroundColor: tone.badgeBg }}
          >
            {initials}
          </span>
          <span className="truncate max-w-[140px]">{card.assignee}</span>
        </div>
      </div>
    </article>
  );
}

interface KanbanCardProps {
  card: CardItem;
  onDelete: (cardId: string) => void;
  onEdit: (cardId: string) => void;
}

export default function KanbanCard({ card, onDelete, onEdit }: KanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    data: {
      type: "card",
      card,
    },
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={{
          ...style,
          borderColor: "var(--accent-indigo)",
          backgroundColor: "var(--accent-indigo-soft)",
        }}
        data-testid={`card-placeholder-${card.id}`}
        className="h-[112px] rounded-xl border-2 border-dashed opacity-60"
      />
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="touch-none"
      {...attributes}
      {...listeners}
    >
      <CardSurface card={card} onDelete={() => onDelete(card.id)} onEdit={() => onEdit(card.id)} />
    </div>
  );
}
