import { Dialog } from './Dialog'

export interface IsiKonfirmasi {
  judul: string
  isi: string
  tombol: string
  onYa: () => void
}

export function Konfirmasi({ judul, isi, tombol, onYa, onTutup }: IsiKonfirmasi & { onTutup: () => void }) {
  return (
    <Dialog judul={judul} onTutup={onTutup}>
      <p className="mt-2 break-words text-redup">{isi}</p>
      {/* "Batal" paling dulu supaya fokus awal dialog tidak jatuh ke tombol yang menghapus. */}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button type="button" className="tombol tombol-garis" onClick={onTutup}>
          Batal
        </button>
        <button
          type="button"
          className="tombol tombol-utama"
          onClick={() => {
            onYa()
            onTutup()
          }}
        >
          {tombol}
        </button>
      </div>
    </Dialog>
  )
}
