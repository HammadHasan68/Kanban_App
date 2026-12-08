import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import KanbanBoard from "@/components/KanbanBoard";

describe("KanbanBoard component", () => {
  it("renders five fixed columns with initial dummy cards", () => {
    render(<KanbanBoard />);

    expect(screen.getByTestId("column-col-backlog")).toBeInTheDocument();
    expect(screen.getByTestId("column-col-ready")).toBeInTheDocument();
    expect(screen.getByTestId("column-col-progress")).toBeInTheDocument();
    expect(screen.getByTestId("column-col-review")).toBeInTheDocument();
    expect(screen.getByTestId("column-col-done")).toBeInTheDocument();

    expect(screen.getByText("Audit design system tokens")).toBeInTheDocument();
    expect(screen.getAllByText("Elena Vance").length).toBeGreaterThan(0);
    expect(screen.getByTestId("task-progress-count")).toHaveTextContent("2 of 11 tasks done");
  });

  it("renames a column inline and supports Escape cancel", async () => {
    const user = userEvent.setup();
    render(<KanbanBoard />);

    await user.click(screen.getByTestId("column-title-col-ready"));
    const input = screen.getByTestId("column-input-col-ready");
    await user.clear(input);
    await user.type(input, "Up Next{Enter}");

    expect(screen.getByTestId("column-title-col-ready")).toHaveTextContent(
      "Up Next"
    );

    // Escape restores previous title
    await user.click(screen.getByTestId("column-title-col-ready"));
    const inputAgain = screen.getByTestId("column-input-col-ready");
    await user.clear(inputAgain);
    await user.type(inputAgain, "Discarded{Escape}");

    expect(screen.getByTestId("column-title-col-ready")).toHaveTextContent(
      "Up Next"
    );
  });

  it("validates and creates a new card in the selected column", async () => {
    const user = userEvent.setup();
    render(<KanbanBoard />);

    await user.click(screen.getByTestId("add-card-btn-col-done"));
    expect(screen.getByTestId("add-card-modal")).toBeInTheDocument();

    await user.click(screen.getByTestId("submit-card-btn"));
    expect(screen.getByTestId("add-card-error")).toHaveTextContent(
      "Please enter a card title."
    );

    await user.type(
      screen.getByTestId("card-title-input"),
      "Publish launch metrics"
    );
    await user.type(screen.getByTestId("card-assignee-input"), "Noah Patel");
    await user.type(
      screen.getByTestId("card-details-input"),
      "Verify core web vitals report."
    );
    await user.click(screen.getByTestId("submit-card-btn"));

    expect(screen.queryByTestId("add-card-modal")).not.toBeInTheDocument();
    const doneColumn = screen.getByTestId("column-col-done");
    expect(within(doneColumn).getByText("Publish launch metrics")).toBeInTheDocument();
    expect(within(doneColumn).getByText("Noah Patel")).toBeInTheDocument();
    expect(screen.getByTestId("column-count-col-done")).toHaveTextContent("3");
    expect(screen.getByTestId("task-progress-count")).toHaveTextContent("2 of 12 tasks done");
  });

  it("deletes a card from its column", async () => {
    const user = userEvent.setup();
    render(<KanbanBoard />);

    await user.click(screen.getByTestId("delete-card-card-1"));

    expect(
      screen.queryByText("Audit design system tokens")
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("column-count-col-backlog")).toHaveTextContent("2");
    expect(screen.getByTestId("task-progress-count")).toHaveTextContent("2 of 10 tasks done");
  });

  it("edits a card's title, details, and responsible person", async () => {
    const user = userEvent.setup();
    render(<KanbanBoard />);

    await user.click(screen.getByTestId("edit-card-card-1"));
    expect(screen.getByTestId("add-card-modal")).toHaveTextContent("Edit Task Card");
    expect(screen.getByTestId("card-title-input")).toHaveValue("Audit design system tokens");
    await user.clear(screen.getByTestId("card-title-input"));
    await user.type(screen.getByTestId("card-title-input"), "Review design tokens");
    await user.clear(screen.getByTestId("card-details-input"));
    await user.type(screen.getByTestId("card-details-input"), "Check accessible contrast.");
    await user.clear(screen.getByTestId("card-assignee-input"));
    await user.type(screen.getByTestId("card-assignee-input"), "Jordan Lee");
    await user.click(screen.getByTestId("submit-card-btn"));

    expect(screen.queryByTestId("add-card-modal")).not.toBeInTheDocument();
    expect(screen.getByText("Review design tokens")).toBeInTheDocument();
    expect(screen.getByText("Check accessible contrast.")).toBeInTheDocument();
    expect(screen.getByText("Jordan Lee")).toBeInTheDocument();
  });

  it("toggles between day and night mode", async () => {
    const user = userEvent.setup();
    render(<KanbanBoard />);

    const root = screen.getByTestId("board-root");
    const toggle = screen.getByTestId("theme-toggle");

    expect(root).toHaveAttribute("data-theme", "day");
    expect(toggle).toHaveTextContent("Night Mode");

    await user.click(toggle);

    expect(root).toHaveAttribute("data-theme", "night");
    expect(toggle).toHaveTextContent("Day Mode");
  });

  it("renders signed-in user email and sign-out control when persistence is enabled", () => {
    render(<KanbanBoard userEmail="alex@example.com" enablePersistence />);

    expect(screen.getByTestId("user-email")).toHaveTextContent("alex@example.com");
    expect(screen.getByTestId("sign-out-btn")).toBeInTheDocument();
  });
});
