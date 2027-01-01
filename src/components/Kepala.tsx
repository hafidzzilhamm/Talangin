import { Alat, IKON_RIWAYAT } from './Alat'
import { Logo } from './Logo'

interface Props {
  onMulaiBaru: () => void
  onPengaturan: () => void
}

export function Kepala({ onMulaiBaru, onPengaturan }: Props) {
  return (
    <header className="kartu mt-2.5 flex items-center justify-between gap-2 rounded-[1.875rem] py-2.5 pr-2.5 pl-4">
      <h1 translate="no" className="flex items-center gap-2 text-2xl leading-none">
        <Logo className="size-9 max-[359px]:hidden" />
        Tombokin
      </h1>
      <div className="flex">
        <Alat
          label="Baru"
          namaLengkap="Mulai baru"
          onClick={onMulaiBaru}
          ikon={
            <>
              <path d="M18 11.5V4.5A1.5 1.5 0 0 0 16.5 3h-10A1.5 1.5 0 0 0 5 4.5V21l2.7-1.8 2.6 1.8 2.2-1.5M9 7.5h5M9 11.5h3" />
              <path d="M17.5 15v6M14.5 18h6" />
            </>
          }
        />
        <Alat label="Riwayat" href="#riwayat" ikon={IKON_RIWAYAT} />
        <Alat
          label="Atur"
          namaLengkap="Pengaturan"
          onClick={onPengaturan}
          ikon={
            <>
              <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
              <circle cx="16" cy="7" r="2.8" />
              <circle cx="8" cy="17" r="2.8" />
            </>
          }
        />
      </div>
    </header>
  )
}
