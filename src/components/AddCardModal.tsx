"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { CardItem, CreateCardInput } from "@/types/kanban";

interface AddCardModalProps {
  columnTitle: string;
  suggestedAssignees: string[];
  onClose: () => void;
  onCreate?: (input: CreateCardInput) => void | Promise<void>;
  card?: CardItem;
  onEdit?: (input: CreateCardInput) => void | Promise<void>;
}

export default function AddCardModal({
  columnTitle,
  suggestedAssignees,
  onClose,
  onCreate,
  card,
  onEdit,
}: AddCardModalProps) {
  const [title, setTitle] = useState(card?.title ?? "");
  const [details, setDetails] = useState(card?.details ?? "");
  const [assignee, setAssignee] = useState(card?.assignee ?? "");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    titleInputRef.current?.focus();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, submitting]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!title.trim()) {
      setError("Please enter a card title.");
      return;
    }
    if (!assignee.trim()) {
      setError("Please enter the person responsible for this task.");
      return;
    }

    setSubmitting(true);
    try {
      if (card && onEdit) await onEdit({ title, details, assignee });
      else if (onCreate) await onCreate({ title, details, assignee });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save card. Please retry."
      );
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-card-modal-title"
        data-testid="add-card-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border p-6 shadow-2xl"
        style={{
          backgroundColor: "var(--bg-card)",
          borderColor: "var(--border-strong)",
          color: "var(--text-primary)",
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span
              className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              style={{
                backgroundColor: "var(--accent-teal-soft)",
                color: "var(--accent-teal-text)",
              }}
            >
              {columnTitle}
            </span>
            <h2
              id="add-card-modal-title"
              className="mt-2 text-lg font-semibold tracking-tight"
            >
              {card ? "Edit Task Card" : "New Task Card"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="cursor-pointer rounded-lg p-1.5 transition-opacity hover:opacity-75"
            style={{ color: "var(--text-muted)" }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          <div>
            <label
              htmlFor="card-title-input"
              className="block text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--text-secondary)" }}
            >
              Title
            </label>
            <input
              ref={titleInputRef}
              id="card-title-input"
              data-testid="card-title-input"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError("");
              }}
              placeholder="e.g. Finalize release notes"
              maxLength={80}
              className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-2"
              style={{
                backgroundColor: "var(--bg-input)",
                borderColor: "var(--border-strong)",
                color: "var(--text-primary)",
                outlineColor: "var(--accent-indigo)",
              }}
            />
          </div>

          <div>
            <label
              htmlFor="card-assignee-input"
              className="block text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--text-secondary)" }}
            >
              Responsible Person
            </label>
            <input
              id="card-assignee-input"
              data-testid="card-assignee-input"
              type="text"
              value={assignee}
              onChange={(e) => {
                setAssignee(e.target.value);
                if (error) setError("");
              }}
              placeholder="e.g. Elena Vance"
              maxLength={48}
              className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-2"
              style={{
                backgroundColor: "var(--bg-input)",
                borderColor: "var(--border-strong)",
                color: "var(--text-primary)",
                outlineColor: "var(--accent-indigo)",
              }}
            />
            {suggestedAssignees.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {suggestedAssignees.map((person) => (
                  <button
                    key={person}
                    type="button"
                    onClick={() => {
                      setAssignee(person);
                      if (error) setError("");
                    }}
                    className="cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors"
                    style={{
                      borderColor:
                        assignee === person
                          ? "var(--accent-indigo)"
                          : "var(--border-subtle)",
                      backgroundColor:
                        assignee === person
                          ? "var(--accent-indigo-soft)"
                          : "transparent",
                      color:
                        assignee === person
                          ? "var(--accent-indigo-text)"
                          : "var(--text-muted)",
                    }}
                  >
                    {person}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="card-details-input"
              className="block text-xs font-semibold uppercase tracking-wider"
              style={{ color: "var(--text-secondary)" }}
            >
              Details
            </label>
            <textarea
              id="card-details-input"
              data-testid="card-details-input"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe the scope or expected outcome..."
              maxLength={240}
              className="mt-1.5 w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm focus:outline-2"
              style={{
                backgroundColor: "var(--bg-input)",
                borderColor: "var(--border-strong)",
                color: "var(--text-primary)",
                outlineColor: "var(--accent-indigo)",
              }}
            />
          </div>

          {error && (
            <p
              role="alert"
              data-testid="add-card-error"
              className="rounded-lg px-3 py-2 text-xs font-medium"
              style={{
                backgroundColor: "var(--accent-coral-soft)",
                color: "var(--accent-coral-text)",
              }}
            >
              {error}
            </p>
          )}

          <div className="mt-1 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              data-testid="cancel-card-btn"
              className="cursor-pointer rounded-xl border px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-80 disabled:opacity-50"
              style={{
                borderColor: "var(--border-strong)",
                color: "var(--text-secondary)",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              data-testid="submit-card-btn"
              className="cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              style={{ backgroundColor: "var(--accent-indigo)" }}
            >
              {submitting ? "Saving..." : card ? "Save Changes" : "Create Card"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
