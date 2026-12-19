import type { FormEvent, ReactNode } from "react";

import { Button } from "@/components/ui/Button";
import { FormError } from "@/components/ui/Feedback";
import { Modal } from "@/components/ui/Modal";

/** Modal wrapping a form: the footer buttons submit the form by id. */
export function FormModal({
  open,
  onClose,
  title,
  description,
  submitLabel = "Save",
  pending = false,
  formError = null,
  onSubmit,
  children,
  size = "lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  submitLabel?: string;
  pending?: boolean;
  formError?: string | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
  size?: "md" | "lg" | "xl";
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size={size}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" form="admin-form" disabled={pending}>
            {pending ? "Saving…" : submitLabel}
          </Button>
        </>
      }
    >
      <form id="admin-form" onSubmit={onSubmit} noValidate className="space-y-5">
        <FormError message={formError} />
        {children}
      </form>
    </Modal>
  );
}
