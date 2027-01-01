interface Props {
  id?: string
  children: string | null | undefined
}

/** Peringatan atau error. Wadahnya selalu ada supaya pembaca layar mengumumkan isinya. */
export function Pesan({ id, children }: Props) {
  return (
    <div id={id} aria-live="polite">
      {children ? (
        <p className="mt-2 rounded-[1.125rem] bg-awas px-3.5 py-2.5 text-sm font-semibold break-words text-di-awas shadow-[inset_0_-4px_6px_rgb(0_0_0/0.1),inset_0_3px_4px_rgb(255_255_255/0.6),0_8px_12px_-6px_var(--bayang)]">
          {children}
        </p>
      ) : null}
    </div>
  )
}
