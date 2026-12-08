"use client";

import type { ReactNode } from "react";

export default function AuthNavigationForm({
  submit,
  className,
  children,
}: {
  submit: (formData: FormData) => Promise<string>;
  className?: string;
  children: ReactNode;
}) {
  return (
    <form
      className={className}
      action={async (formData) => {
        window.location.assign(await submit(formData));
      }}
    >
      {children}
    </form>
  );
}
