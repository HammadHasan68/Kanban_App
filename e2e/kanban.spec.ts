import { expect, test, type Locator, type Page } from "@playwright/test";

async function dragBetween(page: Page, source: Locator, target: Locator) {
  const sourceBox = await source.boundingBox();
  const targetBox = await target.boundingBox();
  if (!sourceBox || !targetBox) {
    throw new Error("Unable to resolve bounding boxes for drag-and-drop");
  }

  const startX = sourceBox.x + sourceBox.width / 2;
  const startY = sourceBox.y + sourceBox.height / 2;
  const endX = targetBox.x + targetBox.width / 2;
  const endY = targetBox.y + targetBox.height / 2;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  // Move past the 5px PointerSensor activation constraint first
  await page.mouse.move(startX + 10, startY + 10, { steps: 5 });
  await page.mouse.move(endX, endY, { steps: 20 });
  await page.mouse.up();
}

test.describe("Kanban Board MVP E2E", () => {
  test("renders five fixed columns, dummy data, and zero console/page errors", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    await page.goto("/");

    const columnIds = [
      "col-backlog",
      "col-ready",
      "col-progress",
      "col-review",
      "col-done",
    ];
    for (const id of columnIds) {
      await expect(page.getByTestId(`column-${id}`)).toBeVisible();
    }

    await expect(page.getByTestId("total-cards-count")).toHaveText("11 cards");
    await expect(page.getByText("Audit design system tokens")).toBeVisible();
    await expect(page.getByText("Elena Vance").first()).toBeVisible();

    // Negative scope checks: no search, no archive, no login
    await expect(page.getByPlaceholder(/search/i)).toHaveCount(0);
    await expect(page.getByRole("button", { name: /archive/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /log ?in|sign ?in/i })).toHaveCount(0);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("renames columns inline with Enter, Escape, and blank-input protection", async ({
    page,
  }) => {
    await page.goto("/");

    const titleBtn = page.getByTestId("column-title-col-ready");
    await expect(titleBtn).toHaveText("Ready");

    // Rename with Enter
    await titleBtn.click();
    const input = page.getByTestId("column-input-col-ready");
    await input.fill("Queued Next");
    await input.press("Enter");
    await expect(titleBtn).toHaveText("Queued Next");

    // Escape cancels rename
    await titleBtn.click();
    const inputEsc = page.getByTestId("column-input-col-ready");
    await inputEsc.fill("Temporary");
    await inputEsc.press("Escape");
    await expect(titleBtn).toHaveText("Queued Next");

    // Blank rename preserves previous name
    await titleBtn.click();
    const inputBlank = page.getByTestId("column-input-col-ready");
    await inputBlank.fill("   ");
    await inputBlank.press("Enter");
    await expect(titleBtn).toHaveText("Queued Next");
  });

  test("adds and deletes cards with validation and empty-column handling", async ({
    page,
  }) => {
    await page.goto("/");

    // Open Add Card modal for Ready column
    await page.getByTestId("add-card-btn-col-ready").click();
    await expect(page.getByTestId("add-card-modal")).toBeVisible();

    // Validation check
    await page.getByTestId("submit-card-btn").click();
    await expect(page.getByTestId("add-card-error")).toContainText(
      "Please enter a card title."
    );

    await page.getByTestId("card-title-input").fill("Benchmark drag latency");
    await page.getByTestId("card-assignee-input").fill("Aria Montgomery");
    await page
      .getByTestId("card-details-input")
      .fill("Measure 60fps transitions across five columns.");
    await page.getByTestId("submit-card-btn").click();

    await expect(page.getByTestId("add-card-modal")).toBeHidden();
    const readyCol = page.getByTestId("column-col-ready");
    await expect(readyCol.getByText("Benchmark drag latency")).toBeVisible();
    await expect(readyCol.getByText("Aria Montgomery")).toBeVisible();
    await expect(page.getByTestId("column-count-col-ready")).toHaveText("3");
    await expect(page.getByTestId("total-cards-count")).toHaveText("12 cards");

    // Delete all cards in Ready column to verify empty state
    await page.getByTestId("delete-card-card-4").click();
    await page.getByTestId("delete-card-card-5").click();
    const dynamicDeleteBtn = readyCol.locator('[data-testid^="delete-card-"]');
    await dynamicDeleteBtn.first().click();

    await expect(page.getByTestId("column-count-col-ready")).toHaveText("0");
    await expect(readyCol.getByText("No cards yet")).toBeVisible();
    await expect(page.getByTestId("total-cards-count")).toHaveText("9 cards");
  });

  test("drags cards across columns, into an empty column, and reorders within a column", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const backlogCol = page.getByTestId("column-col-backlog");
    const progressCol = page.getByTestId("column-col-progress");

    // 1. Drag card-1 from Backlog into In Progress
    await dragBetween(
      page,
      page.getByTestId("card-card-1"),
      page.getByTestId("card-card-6")
    );

    await expect(backlogCol.getByTestId("card-card-1")).toHaveCount(0);
    await expect(progressCol.getByTestId("card-card-1")).toBeVisible();
    await expect(page.getByTestId("column-count-col-backlog")).toHaveText("2");
    await expect(page.getByTestId("column-count-col-progress")).toHaveText("3");

    // 2. Empty col-ready and drag card-2 into the empty dropzone
    await page.getByTestId("delete-card-card-4").click();
    await page.getByTestId("delete-card-card-5").click();
    await expect(page.getByTestId("column-count-col-ready")).toHaveText("0");

    await dragBetween(
      page,
      page.getByTestId("card-card-2"),
      page.getByTestId("column-dropzone-col-ready")
    );

    const readyCol = page.getByTestId("column-col-ready");
    await expect(readyCol.getByTestId("card-card-2")).toBeVisible();
    await expect(page.getByTestId("column-count-col-ready")).toHaveText("1");

    // 3. Reorder within col-done: drag card-10 onto card-11
    const doneCol = page.getByTestId("column-col-done");
    await dragBetween(
      page,
      page.getByTestId("card-card-10"),
      page.getByTestId("card-card-11")
    );

    const doneCardIds = await doneCol
      .locator("article[data-card-id]")
      .evaluateAll((els) => els.map((el) => el.getAttribute("data-card-id")));
    expect(doneCardIds).toEqual(["card-11", "card-10"]);
  });

  test("toggles cleanly between Day and Night modes and supports mobile viewport", async ({
    page,
  }) => {
    await page.goto("/");

    const root = page.getByTestId("board-root");
    const toggle = page.getByTestId("theme-toggle");

    await expect(root).toHaveAttribute("data-theme", "day");
    await expect(root).toHaveCSS("background-color", "rgb(244, 247, 251)");

    await toggle.click();
    await expect(root).toHaveAttribute("data-theme", "night");
    await expect(root).toHaveCSS("background-color", "rgb(8, 13, 26)");

    await toggle.click();
    await expect(root).toHaveAttribute("data-theme", "day");
    await expect(root).toHaveCSS("background-color", "rgb(244, 247, 251)");

    // Mobile viewport smoke check
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByTestId("column-col-backlog")).toBeVisible();
    await expect(page.getByTestId("theme-toggle")).toBeVisible();
  });
});
