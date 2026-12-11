"use client";

import { useActionState, useId, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { createFaq, deleteFaq, updateFaq } from "./actions";

type Faq = {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
  isActive: boolean;
};

type FaqActionState = {
  status: "idle" | "success" | "error";
  message: string;
};

const initialActionState: FaqActionState = { status: "idle", message: "" };

const fieldClassName =
  "mt-1 min-h-11 w-full rounded-[var(--radius)] border border-[var(--border)] bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]";
const labelClassName = "block text-sm font-medium text-[var(--foreground)]";

function FaqFields({ faq, initialOrder, pending }: {
  faq?: Faq;
  initialOrder: number;
  pending: boolean;
}) {
  const fieldId = useId();

  return (
    <>
      <div>
        <label className={labelClassName} htmlFor={`${fieldId}-question`}>Question</label>
        <textarea
          id={`${fieldId}-question`}
          name="question"
          rows={2}
          required
          maxLength={240}
          defaultValue={faq?.question}
          disabled={pending}
          className={fieldClassName}
        />
      </div>
      <div>
        <label className={labelClassName} htmlFor={`${fieldId}-answer`}>Answer</label>
        <textarea
          id={`${fieldId}-answer`}
          name="answer"
          rows={4}
          required
          maxLength={8000}
          defaultValue={faq?.answer}
          disabled={pending}
          className={fieldClassName}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClassName} htmlFor={`${fieldId}-order`}>Display order</label>
          <input
            id={`${fieldId}-order`}
            name="sortOrder"
            type="number"
            min={0}
            max={9999}
            step={1}
            required
            defaultValue={faq?.sortOrder ?? initialOrder}
            disabled={pending}
            className={fieldClassName}
          />
        </div>
        <div>
          <label className={labelClassName} htmlFor={`${fieldId}-status`}>Visibility</label>
          <select
            id={`${fieldId}-status`}
            name="isActive"
            defaultValue={String(faq?.isActive ?? true)}
            disabled={pending}
            className={fieldClassName}
          >
            <option value="true">Published</option>
            <option value="false">Hidden</option>
          </select>
        </div>
      </div>
    </>
  );
}

function ActionMessage({ state }: { state: FaqActionState }) {
  if (!state.message) return null;
  return (
    <p
      role={state.status === "error" ? "alert" : "status"}
      className={state.status === "error" ? "text-sm text-[var(--red-700)]" : "text-sm text-[var(--navy-700)]"}
    >
      {state.message}
    </p>
  );
}

function FaqCreateForm({ initialOrder, onCancel }: { initialOrder: number; onCancel: () => void }) {
  const [state, formAction, pending] = useActionState(createFaq, initialActionState);

  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-[var(--radius)] border border-[var(--border)] bg-white p-4 sm:p-5">
      <h2 className="font-semibold">Add a question</h2>
      <FaqFields initialOrder={initialOrder} pending={pending} />
      <ActionMessage state={state} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" className="min-h-11 sm:min-h-9" disabled={pending}>
          {pending ? "Adding…" : "Add FAQ"}
        </Button>
        <Button type="button" size="sm" className="min-h-11 sm:min-h-9" variant="outline" disabled={pending} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function FaqEditForm({ faq, onCancel }: { faq: Faq; onCancel: () => void }) {
  const action = updateFaq.bind(null, faq.id);
  const [state, formAction, pending] = useActionState(action, initialActionState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <FaqFields faq={faq} initialOrder={faq.sortOrder} pending={pending} />
      <ActionMessage state={state} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" className="min-h-11 sm:min-h-9" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
        <Button type="button" size="sm" className="min-h-11 sm:min-h-9" variant="outline" disabled={pending} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function FaqDeleteForm({ faq }: { faq: Faq }) {
  const [state, formAction, pending] = useActionState(deleteFaq, initialActionState);

  function confirmDelete(event: React.FormEvent<HTMLFormElement>) {
    if (!window.confirm(`Delete "${faq.question}" from the FAQ page?`)) {
      event.preventDefault();
    }
  }

  return (
    <form action={formAction} onSubmit={confirmDelete} className="flex flex-col items-end gap-1">
      <input type="hidden" name="id" value={faq.id} />
      <Button type="submit" size="sm" className="min-h-11 sm:min-h-9" variant="destructive" disabled={pending}>
        {pending ? "Deleting…" : "Delete"}
      </Button>
      <ActionMessage state={state} />
    </form>
  );
}

function FaqRow({ faq }: { faq: Faq }) {
  const [editing, setEditing] = useState(false);

  return (
    <li className="px-4 py-4 sm:px-5">
      {editing ? (
        <FaqEditForm faq={faq} onCancel={() => setEditing(false)} />
      ) : (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-[var(--foreground)]">{faq.question}</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--muted-foreground)]">
              {faq.answer}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[var(--muted-foreground)]">
              <Badge variant={faq.isActive ? "success" : "default"} size="sm">
                {faq.isActive ? "Published" : "Hidden"}
              </Badge>
              <span>Order {faq.sortOrder}</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button type="button" size="sm" className="min-h-11 sm:min-h-9" variant="outline" onClick={() => setEditing(true)}>
              Edit
            </Button>
            <FaqDeleteForm faq={faq} />
          </div>
        </div>
      )}
    </li>
  );
}

export function FaqManager({ faqs, nextSortOrder }: { faqs: Faq[]; nextSortOrder: number }) {
  const [adding, setAdding] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--muted-foreground)]">
          {faqs.length} {faqs.length === 1 ? "FAQ" : "FAQs"} · Published items appear on the public page.
        </p>
        <Button
          type="button"
          size="sm"
          className="min-h-11 sm:min-h-9"
          onClick={() => setAdding((value) => !value)}
        >
          {adding ? "Close form" : "Add FAQ"}
        </Button>
      </div>

      {adding && (
        <FaqCreateForm
          key={nextSortOrder}
          initialOrder={nextSortOrder}
          onCancel={() => setAdding(false)}
        />
      )}

      <ol className="overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-white divide-y divide-[var(--border)]">
        {faqs.length === 0 ? (
          <li className="px-4 py-8 text-center text-sm text-[var(--muted-foreground)]">
            No FAQs yet. Add the first question to publish it on the FAQ page.
          </li>
        ) : (
          faqs.map((faq) => <FaqRow key={faq.id} faq={faq} />)
        )}
      </ol>
    </div>
  );
}
