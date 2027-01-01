import { useEffect, useRef, useState } from 'react'
import type { Kemajuan } from '../lib/fotoStruk'
import { gayaGulir } from '../lib/gulir'

interface Props {
  foto: Blob
  kemajuan: Kemajuan
  selesai: boolean
  onBatal: () => void
}

/** Porsi bilah untuk menyiapkan pembaca dan mencari tulisan. Sisanya untuk membaca. */
const PORSI_SIAP = 0.4
const PORSI_CARI = 0.1

function persenSelesai(k: Kemajuan, selesai: boolean): number {
  if (selesai) return 100
  if (k.tahap === 'siap') return Math.round(k.bagian * PORSI_SIAP * 100)
  const awal = PORSI_SIAP + PORSI_CARI
  // Berhenti di 99 sampai itemnya benar-benar tersusun.
  return Math.min(99, Math.round((awal + (1 - awal) * (k.terbaca / Math.max(1, k.temuan.kotak.length))) * 100))
}

/** Foto struk yang sedang dibaca. Tulisan yang sudah terbaca distabilo di fotonya. Animasinya di index.css. */
export function PindaiStruk({ foto, kemajuan, selesai, onBatal }: Props) {
  const [url, setUrl] = useState<string>()
  const wadah = useRef<HTMLDivElement>(null)
  const persen = persenSelesai(kemajuan, selesai)
  const baca = kemajuan.tahap === 'baca' ? kemajuan : null

  useEffect(() => {
    const alamat = URL.createObjectURL(foto)
    setUrl(alamat)
    return () => URL.revokeObjectURL(alamat)
  }, [foto])

  return (
    <div ref={wadah} className="nampan rounded-[1.75rem] p-4">
      <div className="grid min-h-40 place-items-center">
        {url ? (
          <div className={`pindai ${baca && !selesai ? 'menyala' : ''}`}>
            <img
              src={url}
              alt=""
              className="block max-h-80 max-w-full"
              onLoad={() => wadah.current?.scrollIntoView({ block: 'nearest', behavior: gayaGulir() })}
            />
            {baca ? (
              <svg
                aria-hidden="true"
                viewBox={`0 0 ${baca.temuan.lebar} ${baca.temuan.tinggi}`}
                preserveAspectRatio="none"
                className="absolute inset-0 size-full"
              >
                {baca.temuan.kotak.map((k, i) => (
                  <g
                    key={i}
                    transform={`rotate(${(-baca.temuan.sudut * 180) / Math.PI} ${k.x + k.lebar / 2} ${k.y + k.tinggi / 2})`}
                  >
                    <rect
                      className={`stabilo ${selesai || i < baca.terbaca ? 'terbaca' : ''}`}
                      x={k.x}
                      y={k.y}
                      width={k.lebar}
                      height={k.tinggi}
                      rx={k.tinggi * 0.2}
                    />
                  </g>
                ))}
              </svg>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-3">
        <p aria-live="polite" className="font-bold">
          {selesai ? 'Selesai!' : baca ? 'Lagi baca struknya…' : 'Nyiapin pembaca struk…'}
        </p>
        <span aria-hidden="true" className="font-judul text-xl leading-none text-aksen-kuat">
          {persen}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Baca struk"
        aria-valuenow={persen}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-2.5 h-5 overflow-hidden rounded-full bg-lekuk p-1 shadow-cekung"
      >
        <div className="isi-bilah" style={{ width: `${persen}%` }} />
      </div>
      <div className="mt-1.5 flex min-h-11 items-center justify-between gap-3">
        <p className="text-sm text-redup">
          {baca
            ? `${selesai ? baca.temuan.kotak.length : baca.terbaca} dari ${baca.temuan.kotak.length} tulisan`
            : 'Pertama kali perlu unduh sekitar 10\u00a0MB.'}
        </p>
        <button type="button" className="tombol-teks -mr-2" onClick={onBatal}>
          Batal
        </button>
      </div>
    </div>
  )
}
