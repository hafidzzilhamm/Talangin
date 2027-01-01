import type { ReactNode } from 'react'
import { Logo } from './Logo'

const ALAT =
  'group flex w-14 flex-col items-center gap-1 rounded-2xl text-xs font-bold max-[359px]:w-13'

function Ikon({ children }: { children: ReactNode }) {
  return (
    <span className="grid size-10 place-items-center rounded-full bg-lapis text-aksen-kuat shadow-timbul-kecil transition-[scale] duration-150 group-active:scale-95 group-active:shadow-cekung">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
    </span>
  )
}

interface Props {
  onMulaiBaru: () => void
  onPengaturan: () => void
}

export function Kepala({ onMulaiBaru, onPengaturan }: Props) {
  return (
    <header className="kartu mt-2.5 flex items-center justify-between gap-2 rounded-[1.875rem] py-2.5 pr-2.5 pl-4">
      <h1 translate="no" className="flex items-center gap-2 text-2xl leading-none">
        <Logo className="size-9 max-[359px]:hidden" />
        Talangin
      </h1>
      <div className="flex">
        <button type="button" aria-label="Mulai baru" className={ALAT} onClick={onMulaiBaru}>
          <Ikon>
            <path d="M18 11.5V4.5A1.5 1.5 0 0 0 16.5 3h-10A1.5 1.5 0 0 0 5 4.5V21l2.7-1.8 2.6 1.8 2.2-1.5M9 7.5h5M9 11.5h3" />
            <path d="M17.5 15v6M14.5 18h6" />
          </Ikon>
          Baru
        </button>
        <a href="#riwayat" className={ALAT}>
          <Ikon>
            <path d="M4 5v4.5h4.5M4.6 9.2A8.5 8.5 0 1 1 3.5 13" />
            <path d="M12 8v4.5l3 2" />
          </Ikon>
          Riwayat
        </a>
        <button type="button" aria-label="Pengaturan" className={ALAT} onClick={onPengaturan}>
          <Ikon>
            <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
            <circle cx="16" cy="7" r="2.8" />
            <circle cx="8" cy="17" r="2.8" />
          </Ikon>
          Atur
        </button>
      </div>
    </header>
  )
}
