interface Props {
  id?: string
  children: string | null | undefined
}

/** Peringatan atau error. Wadahnya selalu ada supaya pembaca layar mengumumkan isinya. */
export function Pesan({ id, children }: Props) {
  return (
    <div id={id} aria-live="polite">
      {children ? (
        <p className="mt-2 rounded-lg bg-awas px-3 py-2 text-sm font-semibold break-words text-di-awas">
          {children}
        </p>
      ) : null}
    </div>
  )
}
