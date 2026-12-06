import { describe, expect, it } from "vitest";
import { INITIAL_COLUMNS } from "@/data/initialBoard";
import {
  addCard,
  computeChangedCardPositions,
  deleteCard,
  findColumnByCardId,
  getAssigneeTone,
  getInitials,
  moveCard,
  renameColumn,
} from "@/lib/boardActions";

describe("initialBoard", () => {
  it("defines exactly five fixed columns with valid cards", () => {
    expect(INITIAL_COLUMNS).toHaveLength(5);
    for (const col of INITIAL_COLUMNS) {
      expect(col.id).toBeTruthy();
      expect(col.title.trim().length).toBeGreaterThan(0);
      for (const card of col.cards) {
        expect(Object.keys(card).sort()).toEqual([
          "assignee",
          "details",
          "id",
          "title",
        ]);
        expect(card.title.trim().length).toBeGreaterThan(0);
        expect(card.assignee.trim().length).toBeGreaterThan(0);
      }
    }
  });
});

describe("boardActions", () => {
  it("renames a column and trims surrounding whitespace", () => {
    const next = renameColumn(INITIAL_COLUMNS, "col-ready", "  Prioritized  ");
    const renamed = next.find((c) => c.id === "col-ready");
    expect(renamed?.title).toBe("Prioritized");
    expect(next).toHaveLength(5);
  });

  it("ignores empty or whitespace-only column names", () => {
    const next = renameColumn(INITIAL_COLUMNS, "col-ready", "   ");
    expect(next).toBe(INITIAL_COLUMNS);
  });

  it("adds a new card with title, details, and responsible person", () => {
    const next = addCard(
      INITIAL_COLUMNS,
      "col-backlog",
      {
        title: "  Ship release checklist ",
        details: "  Confirm smoke tests pass  ",
        assignee: "  Devon Brooks  ",
      },
      () => "card-999"
    );

    const backlog = next.find((c) => c.id === "col-backlog");
    expect(backlog?.cards).toHaveLength(INITIAL_COLUMNS[0].cards.length + 1);
    expect(backlog?.cards.at(-1)).toEqual({
      id: "card-999",
      title: "Ship release checklist",
      details: "Confirm smoke tests pass",
      assignee: "Devon Brooks",
    });
  });

  it("rejects card creation when title or assignee is blank", () => {
    const missingTitle = addCard(INITIAL_COLUMNS, "col-backlog", {
      title: "   ",
      details: "Some details",
      assignee: "Devon Brooks",
    });
    expect(missingTitle).toBe(INITIAL_COLUMNS);

    const missingAssignee = addCard(INITIAL_COLUMNS, "col-backlog", {
      title: "Valid title",
      details: "Some details",
      assignee: " ",
    });
    expect(missingAssignee).toBe(INITIAL_COLUMNS);
  });

  it("deletes a card from its column without altering other columns", () => {
    const next = deleteCard(INITIAL_COLUMNS, "col-backlog", "card-2");
    const backlog = next.find((c) => c.id === "col-backlog");
    expect(backlog?.cards.map((c) => c.id)).toEqual(["card-1", "card-3"]);
    expect(next[1]).toEqual(INITIAL_COLUMNS[1]);
  });

  it("reorders cards within the same column", () => {
    const next = moveCard(INITIAL_COLUMNS, "card-1", "card-3");
    const backlog = next.find((c) => c.id === "col-backlog");
    expect(backlog?.cards.map((c) => c.id)).toEqual([
      "card-2",
      "card-3",
      "card-1",
    ]);
  });

  it("moves a card across columns onto a specific target card", () => {
    const next = moveCard(INITIAL_COLUMNS, "card-1", "card-4");
    const backlog = next.find((c) => c.id === "col-backlog");
    const ready = next.find((c) => c.id === "col-ready");

    expect(backlog?.cards.map((c) => c.id)).toEqual(["card-2", "card-3"]);
    expect(ready?.cards.map((c) => c.id)).toEqual([
      "card-1",
      "card-4",
      "card-5",
    ]);
  });

  it("moves a card across columns onto a column container", () => {
    const next = moveCard(INITIAL_COLUMNS, "card-1", "col-done");
    const backlog = next.find((c) => c.id === "col-backlog");
    const done = next.find((c) => c.id === "col-done");

    expect(backlog?.cards.some((c) => c.id === "card-1")).toBe(false);
    expect(done?.cards.at(-1)?.id).toBe("card-1");
  });

  it("finds a column by card id", () => {
    expect(findColumnByCardId(INITIAL_COLUMNS, "card-7")?.id).toBe(
      "col-progress"
    );
    expect(findColumnByCardId(INITIAL_COLUMNS, "missing")).toBeUndefined();
  });

  it("computes initials and deterministic accent tones", () => {
    expect(getInitials("Elena Vance")).toBe("EV");
    expect(getInitials("Marcus")).toBe("M");
    expect(getInitials("   ")).toBe("?");
    expect(["indigo", "teal", "coral"]).toContain(getAssigneeTone("Elena Vance"));
    expect(getAssigneeTone("Elena Vance")).toBe(getAssigneeTone("Elena Vance"));
  });

  it("computes only changed card positions after moving across columns", () => {
    const withDbIds = INITIAL_COLUMNS.map((col, idx) => ({
      ...col,
      dbId: idx + 100,
    }));
    const next = moveCard(withDbIds, "card-1", "col-done");
    const changes = computeChangedCardPositions(withDbIds, next);

    expect(changes).toEqual([
      { cardId: "card-2", columnId: "col-backlog", columnDbId: 100, position: 0 },
      { cardId: "card-3", columnId: "col-backlog", columnDbId: 100, position: 1 },
      { cardId: "card-1", columnId: "col-done", columnDbId: 104, position: 2 },
    ]);
  });

  it("returns no position changes when board state is unchanged", () => {
    expect(computeChangedCardPositions(INITIAL_COLUMNS, INITIAL_COLUMNS)).toEqual(
      []
    );
  });
});
