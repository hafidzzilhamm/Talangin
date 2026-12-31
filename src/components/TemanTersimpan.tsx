import { useState } from 'react'
import type { Teman } from '../types'

/** Daftar teman di Pengaturan, untuk menghapus yang salah ketik atau tidak perlu diingat. */
export function TemanTersimpan({ teman, onLupakan }: { teman: Teman[]; onLupakan: (nama: string) => void }) {
  /** Nama yang tombol hapusnya sudah diketuk sekali. */
  const [yakin, setYakin] = useState<string | null>(null)

  return (
    <section aria-labelledby="judul-teman" className="mt-6">
      <h3 id="judul-teman" className="font-bold">
        Teman tersimpan
      </h3>
      {teman.length === 0 ? (
        <p className="mt-1 text-sm text-redup">Nama yang pernah kamu pakai bakal diingat di HP ini.</p>
      ) : (
        <ul className="mt-2">
          {teman.map((t) => (
            <li key={t.nama} className="flex items-center justify-between gap-4 border-t-2 border-garis py-1">
              <div translate="no" className="min-w-0">
                <p className="truncate font-semibold">{t.nama}</p>
                {t.rekening ? <p className="truncate text-sm text-redup">{t.rekening}</p> : null}
              </div>
              <button
                type="button"
                aria-label={yakin === t.nama ? `Yakin hapus ${t.nama}?` : `Hapus ${t.nama} dari teman tersimpan`}
                className="tombol-teks -mr-2 shrink-0 text-sm"
                onBlur={() => setYakin(null)}
                onClick={() => (yakin === t.nama ? onLupakan(t.nama) : setYakin(t.nama))}
              >
                {yakin === t.nama ? 'Yakin hapus?' : 'Hapus'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
