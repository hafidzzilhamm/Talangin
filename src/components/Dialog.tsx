import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'

interface Props {
  judul: string
  onTutup: () => void
  children: ReactNode
}

/** Lembar bawah di HP, kotak di tengah pada layar lebar. Fokus dan tombol Esc diurus <dialog>. */
export function Dialog({ judul, onTutup, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const idJudul = useId()

  // Layout effect: ditutup selagi masih di halaman, supaya fokus kembali ke tombol pembukanya.
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={idJudul}
      onCancel={(e) => {
        e.preventDefault()
        onTutup()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onTutup()
      }}
      className="mx-auto mt-auto mb-0 max-h-[85dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl bg-lapis text-tinta backdrop:bg-black/50 sm:mb-auto sm:rounded-3xl"
    >
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <h2 id={idJudul} className="text-2xl leading-tight break-words">
          {judul}
        </h2>
        {children}
      </div>
    </dialog>
  )
}
