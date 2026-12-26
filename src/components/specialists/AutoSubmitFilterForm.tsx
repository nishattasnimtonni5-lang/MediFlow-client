"use client";

import type { FormEvent, ReactNode } from "react";
import { useRouter } from "next/navigation";

interface AutoSubmitFilterFormProps {
  children: ReactNode;
  className?: string;
  "aria-label"?: string;
}

/**
 * Filter form for the specialist catalog. Submits through the Next.js router
 * (soft navigation) so results update without a full page reload, and applies
 * dropdown changes (sort, department, fee) immediately on change.
 */
export default function AutoSubmitFilterForm({
  children,
  className,
  ...props
}: AutoSubmitFilterFormProps) {
  const router = useRouter();

  const submit = (form: HTMLFormElement) => {
    const formData = new FormData(form);
    const params = new URLSearchParams();
    for (const [key, value] of formData.entries()) {
      const text = String(value).trim();
      if (text) {
        params.set(key, text);
      }
    }
    const query = params.toString();
    router.push(query ? `/specialists?${query}` : "/specialists");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit(event.currentTarget);
  };

  return (
    <form
      method="get"
      action="/specialists"
      className={className}
      onSubmit={handleSubmit}
      onChange={(event) => {
        const target = event.target;
        if (target instanceof HTMLSelectElement && target.form) {
          submit(target.form);
        }
      }}
      {...props}
    >
      {children}
    </form>
  );
}
