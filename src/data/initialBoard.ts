import type { Column } from "@/types/kanban";

export const INITIAL_COLUMNS: Column[] = [
  {
    id: "col-backlog",
    title: "Backlog",
    cards: [
      {
        id: "card-1",
        title: "Audit design system tokens",
        details: "Align surface contrast ratios and spacing rhythm across day and night palettes.",
        assignee: "Elena Vance",
      },
      {
        id: "card-2",
        title: "Define telemetry event schema",
        details: "Document standard payload keys for board interaction latency benchmarks.",
        assignee: "Marcus Chen",
      },
      {
        id: "card-3",
        title: "Draft onboarding copy",
        details: "Write concise empty-state helper text for newly renamed workflow columns.",
        assignee: "Priya Nair",
      },
    ],
  },
  {
    id: "col-ready",
    title: "Ready",
    cards: [
      {
        id: "card-4",
        title: "Refine drag overlay physics",
        details: "Add subtle scale lift and soft drop-shadow feedback when dragging cards.",
        assignee: "Liam O'Connor",
      },
      {
        id: "card-5",
        title: "Build keyboard focus rings",
        details: "Ensure card controls and column rename inputs meet WCAG 2.2 focus visibility.",
        assignee: "Sofia Alvarez",
      },
    ],
  },
  {
    id: "col-progress",
    title: "In Progress",
    cards: [
      {
        id: "card-6",
        title: "Implement inline column rename",
        details: "Support click-to-edit headers with Enter to commit and Escape to revert.",
        assignee: "Marcus Chen",
      },
      {
        id: "card-7",
        title: "Compose vibrant contrast theme",
        details: "Pair electric indigo, emerald teal, and warm coral accents on crisp neutrals.",
        assignee: "Elena Vance",
      },
    ],
  },
  {
    id: "col-review",
    title: "In Review",
    cards: [
      {
        id: "card-8",
        title: "Verify cross-column card sorting",
        details: "Test pointer and keyboard drag transitions between populated and empty columns.",
        assignee: "Liam O'Connor",
      },
      {
        id: "card-9",
        title: "Review card composer ergonomics",
        details: "Validate tab order across title, details, and responsible person inputs.",
        assignee: "Priya Nair",
      },
    ],
  },
  {
    id: "col-done",
    title: "Done",
    cards: [
      {
        id: "card-10",
        title: "Scaffold Next.js workspace",
        details: "Initialize App Router, TypeScript strict mode, and Tailwind CSS v4 pipeline.",
        assignee: "Sofia Alvarez",
      },
      {
        id: "card-11",
        title: "Configure unit test runner",
        details: "Wire Vitest with jsdom and React Testing Library for fast component checks.",
        assignee: "Marcus Chen",
      },
    ],
  },
];
