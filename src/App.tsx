import { useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { BiayaTambahan } from './components/BiayaTambahan'
import { CocokStruk } from './components/CocokStruk'
import { DaftarItem } from './components/DaftarItem'
import { DaftarOrang } from './components/DaftarOrang'
import { FotoStruk } from './components/FotoStruk'
import { Hasil } from './components/Hasil'
import { Konfirmasi, type IsiKonfirmasi } from './components/Konfirmasi'
import { Logo } from './components/Logo'
import { Pembayar } from './components/Pembayar'
import { Pengaturan } from './components/Pengaturan'
import { Pesan } from './components/Pesan'
import { Riwayat } from './components/Riwayat'
import { TempatMakan } from './components/TempatMakan'
import { useTagihan } from './hooks/useTagihan'
import { formatRupiah, formatWaktu } from './lib/format'
import { hitungSubtotal, hitungTotal } from './lib/hitung'
import type { IsiStruk } from './lib/struk'
import { cariPembayar, itemBelumDipilih, itemMilik, jumlahPeserta } from './lib/tagihan'
import { biayaValid, cekSiap, type Masalah } from './lib/validasi'
import type { Orang } from './types'

function pantauHash(onUbah: () => void) {
  window.addEventListener('hashchange', onUbah)
  return () => window.removeEventListener('hashchange', onUbah)
}

/** Gulir ke bagian yang perlu dibereskan dan fokuskan kontrol pertamanya. */
function bawaKe(target: string) {
  const elemen = document.getElementById(target)
  const kontrol = elemen?.matches('input')
    ? elemen
    : elemen?.querySelector<HTMLElement>('input:not([type=file]), [aria-pressed]')
  kontrol?.focus({ preventScroll: true })
  const halus = !matchMedia('(prefers-reduced-motion: reduce)').matches
  elemen?.scrollIntoView({ block: 'center', behavior: halus ? 'smooth' : 'auto' })
}

export function App() {
  const { tagihan, teman, riwayat, ...aksi } = useTagihan()
  const hash = useSyncExternalStore(pantauHash, () => location.hash)
  const [dicoba, setDicoba] = useState(false)
  const [draf, setDraf] = useState({ orang: false, item: false })
  const [konfirmasi, setKonfirmasi] = useState<IsiKonfirmasi | null>(null)
  const [pengaturan, setPengaturan] = useState(false)
  /** Naik tiap tagihannya diganti, supaya isian yang belum disimpan ikut bersih. */
  const [sesi, setSesi] = useState(0)
  /** Hasil foto terakhir. Nomornya mengulang DaftarItem, supaya form yang terbuka ikut tertutup. */
  const [struk, setStruk] = useState({ nomor: 0, info: '' })

  const [itemTerbuka, setItemTerbuka] = useState(() => itemBelumDipilih(tagihan.item)?.id ?? null)

  const pembayar = cariPembayar(tagihan)
  const belumDipilih = tagihan.item.filter((i) => jumlahPeserta(i) === 0)
  const masalah: Masalah[] = [
    ...(draf.orang ? [{ target: 'nama-orang', pesan: 'Ada nama yang belum ditambahin.' }] : []),
    ...(draf.item ? [{ target: 'nama-item', pesan: 'Ada item yang belum disimpan.' }] : []),
    ...cekSiap(tagihan),
  ]

  const dialogKonfirmasi = konfirmasi ? (
    <Konfirmasi {...konfirmasi} onTutup={() => setKonfirmasi(null)} />
  ) : null

  /** Bersihkan sisa tagihan sebelumnya: isian setengah jalan, peringatan, dan info struk. */
  const segarkan = (dibuka: string | null = null) => {
    setItemTerbuka(dibuka)
    setDraf({ orang: false, item: false })
    setDicoba(false)
    setStruk((s) => ({ ...s, info: '' }))
    setSesi((n) => n + 1)
  }

  if (hash === '#hasil' && pembayar && masalah.length === 0)
    return <Hasil key={tagihan.waktu} tagihan={tagihan} pembayar={pembayar} onLunas={aksi.tandaiLunas} />

  if (hash === '#riwayat')
    return (
      <>
        <Riwayat
          riwayat={riwayat}
          onBuka={(t) => {
            aksi.bukaRiwayat(t)
            segarkan(itemBelumDipilih(t.item)?.id)
          }}
          onHapus={(t) =>
            setKonfirmasi({
              judul: 'Hapus tagihan ini?',
              isi: `Tagihan ${formatWaktu(t.waktu)} bakal hilang dari riwayat dan nggak bisa dikembalikan.`,
              tombol: 'Hapus',
              onYa: () => {
                aksi.hapusRiwayat(t.waktu)
                if (t.waktu === tagihan.waktu) segarkan()
              },
            })
          }
        />
        {dialogKonfirmasi}
      </>
    )

  const lihatHasil = () => {
    const pertama = masalah[0]
    if (!pertama) {
      setDicoba(false)
      aksi.ingatTeman()
      location.hash = 'hasil'
      return
    }
    flushSync(() => {
      setDicoba(true)
      const item = belumDipilih.find((i) => pertama.target === `item-${i.id}`)
      if (item) setItemTerbuka(item.id)
    })
    bawaKe(pertama.target)
  }

  const pakaiStruk = (isi: IsiStruk) => {
    const terapkan = () => {
      flushSync(() => {
        setItemTerbuka(aksi.isiDariStruk(isi))
        setDraf((d) => ({ ...d, item: false }))
        setDicoba(false)
        setStruk(({ nomor }) => ({
          nomor: nomor + 1,
          info: `${isi.item.length} item kebaca dari struk. Cek dulu nama, harga, dan jumlahnya, baru pilih siapa yang ikut.${
            isi.total === null ? ' Total di struknya nggak kebaca, jadi cocokin sendiri ya.' : ''
          }`,
        }))
      })
      document.getElementById('item')?.scrollIntoView({ block: 'start' })
    }
    if (tagihan.item.length === 0) return terapkan()
    setKonfirmasi({
      judul: 'Ganti dengan isi struk?',
      isi: `${isi.item.length} item kebaca. Item, diskon, service, dan pajak yang sekarang bakal diganti.`,
      tombol: 'Ganti',
      onYa: terapkan,
    })
  }

  const hapusOrang = (orang: Orang) => {
    const jumlahItem = itemMilik(tagihan, orang.id).length
    const akibat = [
      jumlahItem > 0
        ? `${orang.nama} ikut di ${jumlahItem} item dan bakal dilepas dari situ.`
        : `${orang.nama} belum ikut item apa pun.`,
      orang.id === pembayar?.id ? 'Kamu juga perlu pilih lagi siapa yang bayar duluan.' : '',
    ]
    setKonfirmasi({
      judul: `Hapus ${orang.nama}?`,
      isi: akibat.filter(Boolean).join(' '),
      tombol: 'Hapus',
      onYa: () => aksi.hapusOrang(orang.id),
    })
  }

  return (
    <>
      <a
        href="#isi"
        onClick={(e) => {
          e.preventDefault()
          bawaKe('isi')
        }}
        className="tombol tombol-utama sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-10 focus:px-5 focus:py-3"
      >
        Langsung ke isian
      </a>
      <div key={sesi} className="mx-auto max-w-2xl tepi pt-[env(safe-area-inset-top)] pb-44 lg:max-w-5xl">
        <header className="flex items-center justify-between gap-2 py-4">
          <h1 translate="no" className="flex items-center gap-2 text-2xl leading-none">
            <Logo className="size-8 max-[359px]:hidden" />
            Talangin
          </h1>
          <div className="-mr-2 flex items-center">
            <button
              type="button"
              className="tombol-teks"
              onClick={() =>
                setKonfirmasi({
                  judul: 'Mulai tagihan baru?',
                  isi:
                    tagihan.item.length > 0
                      ? 'Tagihan yang ini tetap ada di Riwayat, jadi bisa kamu buka lagi.'
                      : 'Isian yang sekarang bakal dikosongin.',
                  tombol: 'Mulai baru',
                  onYa: () => {
                    aksi.mulaiBaru()
                    segarkan()
                    window.scrollTo(0, 0)
                  },
                })
              }
            >
              Mulai baru
            </button>
            <a
              href="#riwayat"
              aria-label="Riwayat"
              className="grid size-11 place-items-center rounded-lg text-redup hover:text-tinta"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 5v4.5h4.5M4.6 9.2A8.5 8.5 0 1 1 3.5 13" />
                <path d="M12 8v4.500l3 2" />
              </svg>
            </a>
            <button
              type="button"
              aria-label="Pengaturan"
              className="grid size-11 place-items-center rounded-lg text-redup hover:text-tinta"
              onClick={() => setPengaturan(true)}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
                <circle cx="16" cy="7" r="2.8" />
                <circle cx="8" cy="17" r="2.8" />
              </svg>
            </button>
          </div>
        </header>

        <main id="isi" className="mt-3 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:gap-16">
          <div className="grid grid-cols-1 content-start gap-10">
            <DaftarOrang
              orang={tagihan.orang}
              teman={teman}
              onTambah={aksi.tambahOrang}
              onHapus={hapusOrang}
              onDraf={(ada) => setDraf((d) => ({ ...d, orang: ada }))}
            />
            <DaftarItem
              key={struk.nomor}
              item={tagihan.item}
              orang={tagihan.orang}
              terbuka={itemTerbuka}
              onBuka={setItemTerbuka}
              peringatkan={dicoba}
              onTambah={(isi) => setItemTerbuka(aksi.tambahItem(isi))}
              onUbah={aksi.ubahItem}
              onTambahPorsi={aksi.tambahPorsi}
              onKurangiPorsi={aksi.kurangiPorsi}
              onSemua={aksi.pilihSemua}
              onDraf={(ada) => setDraf((d) => ({ ...d, item: ada }))}
              foto={
                <>
                  <FotoStruk onTerbaca={pakaiStruk} />
                  <p aria-live="polite" className="mt-3 text-sm text-redup empty:hidden">
                    {tagihan.item.length > 0 ? struk.info : ''}
                  </p>
                </>
              }
              cocok={
                tagihan.totalStruk !== null && biayaValid(tagihan) ? (
                  <CocokStruk
                    totalStruk={tagihan.totalStruk}
                    total={hitungTotal(tagihan).total}
                    onAbaikan={() => aksi.ubah({ totalStruk: null })}
                  />
                ) : null
              }
              onHapus={(item) =>
                setKonfirmasi({
                  judul: `Hapus ${item.nama}?`,
                  isi: 'Item ini bakal hilang dari tagihan.',
                  tombol: 'Hapus',
                  onYa: () => {
                    aksi.hapusItem(item.id)
                    setDraf((d) => ({ ...d, item: false }))
                  },
                })
              }
            />
          </div>
          <div className="grid grid-cols-1 content-start gap-10">
            <BiayaTambahan
              diskon={tagihan.diskon}
              service={tagihan.service}
              pajak={tagihan.pajak}
              subtotal={hitungSubtotal(tagihan)}
              onUbah={aksi.ubah}
            />
            <Pembayar
              orang={tagihan.orang}
              pembayar={pembayar}
              peringatkan={dicoba}
              onPilih={(pembayarId) => aksi.ubah({ pembayarId })}
              onRekening={aksi.ubahRekening}
            />
            <TempatMakan tempat={tagihan.tempat} onUbah={(tempat) => aksi.ubah({ tempat })} />
          </div>
        </main>
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t-2 border-garis bg-lapis">
        <div className="mx-auto max-w-2xl tepi pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:max-w-5xl">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div>
              <p className="text-sm text-redup">Total tagihan</p>
              <p className="font-judul text-2xl leading-tight whitespace-nowrap">
                {biayaValid(tagihan) ? formatRupiah(hitungTotal(tagihan).total) : 'Cek biaya dulu'}
              </p>
              {belumDipilih.length > 0 && tagihan.orang.length > 0 ? (
                <p className="text-sm font-semibold text-aksen-teks">{belumDipilih.length} item belum dipilih</p>
              ) : null}
            </div>
            <button type="button" className="tombol tombol-utama shrink-0" onClick={lihatHasil}>
              Lihat hasil
            </button>
          </div>
          <Pesan>{dicoba ? masalah[0]?.pesan : null}</Pesan>
        </div>
      </div>

      {dialogKonfirmasi}
      {pengaturan ? (
        <Pengaturan teman={teman} onLupakan={aksi.lupakanTeman} onTutup={() => setPengaturan(false)} />
      ) : null}
    </>
  )
}
