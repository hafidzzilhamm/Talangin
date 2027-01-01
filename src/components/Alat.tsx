import type { ReactNode } from 'react'

const IKON =
  'grid shrink-0 place-items-center rounded-full bg-lapis text-aksen-kuat shadow-timbul-kecil transition-[scale] duration-150 group-active:scale-95 group-active:shadow-cekung'

function Gambar({ className, children }: { className: string; children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}

export const IKON_RIWAYAT = (
  <>
    <path d="M4 5v4.5h4.5M4.6 9.2A8.5 8.5 0 1 1 3.5 13" />
    <path d="M12 8v4.5l3 2" />
  </>
)

interface Props {
  label: string
  /** Nama lengkapnya, kalau labelnya dipendekkan. */
  namaLengkap?: string
  /** Isi SVG di kotak 24x24. */
  ikon: ReactNode
}

/** Tombol bulat berikon dengan label kecil di bawahnya. Jadi tautan kalau diberi href. */
export function Alat({
  label,
  namaLengkap,
  ikon,
  ...aksi
}: Props & ({ href: string } | { onClick: () => void })) {
  const className = 'group flex w-14 shrink-0 flex-col items-center gap-1 rounded-2xl text-xs font-bold max-[359px]:w-13'
  const isi = (
    <>
      <span className={`${IKON} size-10`}>
        <Gambar className="size-5.5">{ikon}</Gambar>
      </span>
      {label}
    </>
  )
  return 'href' in aksi ? (
    <a href={aksi.href} aria-label={namaLengkap} className={className}>
      {isi}
    </a>
  ) : (
    <button type="button" aria-label={namaLengkap} className={className} onClick={aksi.onClick}>
      {isi}
    </button>
  )
}

/** Kembali ke halaman isian. Tanpa children, hanya panahnya yang tampil. */
export function Kembali({ children }: { children?: ReactNode }) {
  return (
    <a
      href="#isi"
      aria-label={children ? undefined : 'Kembali ke tagihan'}
      className="group flex items-center gap-3 rounded-full font-bold"
    >
      <span className={`${IKON} size-11`}>
        <Gambar className="size-6">
          <path d="M14.5 5.5L8 12l6.5 6.5" />
        </Gambar>
      </span>
      {children}
    </a>
  )
}
