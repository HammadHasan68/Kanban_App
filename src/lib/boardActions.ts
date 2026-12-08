import type { CardItem, Column, CreateCardInput } from "@/types/kanban";

export type AccentTone = "indigo" | "teal" | "coral";

const ACCENT_TONES: AccentTone[] = ["indigo", "teal", "coral"];

/** Generates a compact unique card ID for in-memory session state. */
export function generateCardId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `card-${crypto.randomUUID()}`;
  }
  return `card-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Extracts 1 to 2 uppercase initials from a responsible person's name. */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Maps an assignee name deterministically to one of the three vibrant contrast tones. */
export function getAssigneeTone(name: string): AccentTone {
  const normalized = name.trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return ACCENT_TONES[hash % ACCENT_TONES.length];
}

/** Renames one of the five fixed columns when the trimmed title is non-empty. */
export function renameColumn(
  columns: Column[],
  columnId: string,
  nextTitle: string
): Column[] {
  const trimmed = nextTitle.trim();
  if (!trimmed) return columns;

  return columns.map((col) =>
    col.id === columnId ? { ...col, title: trimmed } : col
  );
}

/** Adds a new card with title, details, and responsible person to the target column. */
export function addCard(
  columns: Column[],
  columnId: string,
  input: CreateCardInput,
  idFactory: () => string = generateCardId
): Column[] {
  const title = input.title.trim();
  const details = input.details.trim();
  const assignee = input.assignee.trim();

  if (!title || !assignee) return columns;

  const newCard: CardItem = {
    id: idFactory(),
    title,
    details,
    assignee,
  };

  return columns.map((col) =>
    col.id === columnId ? { ...col, cards: [...col.cards, newCard] } : col
  );
}

/** Deletes a card by ID from the specified column. */
export function deleteCard(
  columns: Column[],
  columnId: string,
  cardId: string
): Column[] {
  return columns.map((col) =>
    col.id === columnId
      ? { ...col, cards: col.cards.filter((card) => card.id !== cardId) }
      : col
  );
}

/** Updates the editable fields of a card in its current column. */
export function updateCard(
  columns: Column[],
  columnId: string,
  cardId: string,
  input: CreateCardInput
): Column[] {
  const title = input.title.trim();
  const assignee = input.assignee.trim();
  if (!title || !assignee) return columns;

  return columns.map((col) =>
    col.id === columnId
      ? {
          ...col,
          cards: col.cards.map((card) =>
            card.id === cardId
              ? { ...card, title, details: input.details.trim(), assignee }
              : card
          ),
        }
      : col
  );
}

/** Finds the column containing a given card ID. */
export function findColumnByCardId(
  columns: Column[],
  cardId: string
): Column | undefined {
  return columns.find((col) => col.cards.some((card) => card.id === cardId));
}

export interface CardPositionChange {
  cardId: string;
  columnId: string;
  columnDbId?: number;
  position: number;
}

/** Computes cards whose column or position index changed between two board snapshots. */
export function computeChangedCardPositions(
  previous: Column[],
  next: Column[]
): CardPositionChange[] {
  const previousLocation = new Map<
    string,
    { columnId: string; position: number }
  >();

  for (const col of previous) {
    col.cards.forEach((card, index) => {
      previousLocation.set(card.id, { columnId: col.id, position: index });
    });
  }

  const changes: CardPositionChange[] = [];
  for (const col of next) {
    col.cards.forEach((card, index) => {
      const prev = previousLocation.get(card.id);
      if (!prev || prev.columnId !== col.id || prev.position !== index) {
        changes.push({
          cardId: card.id,
          columnId: col.id,
          columnDbId: col.dbId,
          position: index,
        });
      }
    });
  }

  return changes;
}

/**
 * Moves a card within the same column or across columns.
 * `overId` may be another card ID or a destination column ID.
 */
export function moveCard(
  columns: Column[],
  activeCardId: string,
  overId: string
): Column[] {
  if (activeCardId === overId) return columns;

  const sourceColIndex = columns.findIndex((col) =>
    col.cards.some((card) => card.id === activeCardId)
  );
  if (sourceColIndex === -1) return columns;

  const sourceCol = columns[sourceColIndex];
  const activeCardIndex = sourceCol.cards.findIndex(
    (card) => card.id === activeCardId
  );
  const activeCard = sourceCol.cards[activeCardIndex];

  const overColumnIndex = columns.findIndex((col) => col.id === overId);
  const overCardColumnIndex = columns.findIndex((col) =>
    col.cards.some((card) => card.id === overId)
  );

  const targetColIndex =
    overColumnIndex !== -1 ? overColumnIndex : overCardColumnIndex;

  if (targetColIndex === -1) return columns;

  // Same-column reorder
  if (sourceColIndex === targetColIndex) {
    const cards = [...sourceCol.cards];
    const targetCardIndex =
      overColumnIndex !== -1
        ? cards.length - 1
        : cards.findIndex((card) => card.id === overId);

    if (targetCardIndex === -1 || targetCardIndex === activeCardIndex) {
      return columns;
    }

    cards.splice(activeCardIndex, 1);
    cards.splice(targetCardIndex, 0, activeCard);

    return columns.map((col, index) =>
      index === sourceColIndex ? { ...col, cards } : col
    );
  }

  // Cross-column move
  const sourceCards = sourceCol.cards.filter((card) => card.id !== activeCardId);
  const targetCol = columns[targetColIndex];
  const targetCards = [...targetCol.cards];

  if (overColumnIndex !== -1) {
    targetCards.push(activeCard);
  } else {
    const overCardIndex = targetCards.findIndex((card) => card.id === overId);
    const insertAt = overCardIndex === -1 ? targetCards.length : overCardIndex;
    targetCards.splice(insertAt, 0, activeCard);
  }

  return columns.map((col, index) => {
    if (index === sourceColIndex) return { ...col, cards: sourceCards };
    if (index === targetColIndex) return { ...col, cards: targetCards };
    return col;
  });
}
