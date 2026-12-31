import { useRef, useState, type FormEvent } from 'react'
import type { IsiItem } from '../hooks/useTagihan'
import { cekItem, NAMA_ITEM_MAKS, rapikanNama, type DrafItem, type SalahItem } from '../lib/validasi'
import { InputAngka } from './InputAngka'
import { Pesan } from './Pesan'

interface Props {
  awal?: IsiItem
  fokus?: boolean
  onSimpan: (isi: IsiItem) => void
  onBatal?: () => void
  onHapus?: () => void
  /** Ada isian yang belum disimpan. */
  onDraf: (ada: boolean) => void
}

const KOSONG: DrafItem = { nama: '', harga: null, jumlah: 1 }

export function FormItem({ awal, fokus = false, onSimpan, onBatal, onHapus, onDraf }: Props) {
  const mulai = awal ?? KOSONG
  const [draf, setDraf] = useState<DrafItem>(mulai)
  const [salah, setSalah] = useState<SalahItem>({})
  const form = useRef<HTMLFormElement>(null)

  const ganti = (perubahan: Partial<DrafItem>) => {
    const baru = { ...draf, ...perubahan }
    setDraf(baru)
    setSalah({})
    onDraf(
      baru.nama.trim() !== mulai.nama || baru.harga !== mulai.harga || baru.jumlah !== mulai.jumlah,
    )
  }

  const simpan = (e: FormEvent) => {
    e.preventDefault()
    const cek = cekItem(draf)
    setSalah(cek)
    const pertama = (['nama', 'harga', 'jumlah'] as const).find((bidang) => cek[bidang])
    if (pertama) {
      form.current?.querySelector<HTMLInputElement>(`[name="${pertama}-item"]`)?.focus()
      return
    }
    onSimpan({ nama: rapikanNama(draf.nama), harga: draf.harga!, jumlah: draf.jumlah! })
  }

  return (
    <form ref={form} onSubmit={simpan} noValidate aria-label={awal ? `Ubah ${awal.nama}` : 'Item baru'}>
      <label htmlFor="nama-item" className="font-semibold">
        Nama item
      </label>
      <input
        id="nama-item"
        name="nama-item"
        type="text"
        autoComplete="off"
        autoFocus={fokus}
        maxLength={NAMA_ITEM_MAKS}
        placeholder="Misalnya nasi goreng…"
        value={draf.nama}
        onChange={(e) => ganti({ nama: e.target.value })}
        aria-invalid={salah.nama !== undefined}
        aria-describedby="salah-nama-item"
        className="bidang mt-1"
      />
      <Pesan id="salah-nama-item">{salah.nama}</Pesan>

      <div className="mt-3 grid grid-cols-[1fr_6rem] gap-3">
        <div>
          <label htmlFor="harga-item" className="font-semibold">
            Harga satuan
          </label>
          <div className="relative mt-1">
            <span aria-hidden="true" className="absolute inset-y-0 left-4 grid place-items-center font-semibold text-redup">
              Rp
            </span>
            <InputAngka
              id="harga-item"
              name="harga-item"
              placeholder="25.000…"
              nilai={draf.harga}
              onUbah={(harga) => ganti({ harga })}
              aria-invalid={salah.harga !== undefined}
              aria-describedby="salah-harga-item"
              className="pl-11"
            />
          </div>
        </div>
        <div>
          <label htmlFor="jumlah-item" className="font-semibold">
            Jumlah
          </label>
          <InputAngka
            id="jumlah-item"
            name="jumlah-item"
            nilai={draf.jumlah}
            onUbah={(jumlah) => ganti({ jumlah })}
            aria-invalid={salah.jumlah !== undefined}
            aria-describedby="salah-jumlah-item"
            className="mt-1"
          />
        </div>
      </div>
      <Pesan id="salah-harga-item">{salah.harga}</Pesan>
      <Pesan id="salah-jumlah-item">{salah.jumlah}</Pesan>

      <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-3">
        <button type="submit" className="tombol tombol-garis">
          Simpan item
        </button>
        {onBatal ? (
          <button type="button" className="tombol-teks" onClick={onBatal}>
            Batal
          </button>
        ) : null}
        {onHapus ? (
          <button type="button" className="tombol-teks ml-auto" onClick={onHapus}>
            Hapus item
          </button>
        ) : null}
      </div>
    </form>
  )
}
