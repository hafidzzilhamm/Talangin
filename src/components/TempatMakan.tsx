import { TEMPAT_MAKS } from '../lib/validasi'

export function TempatMakan({ tempat, onUbah }: { tempat: string; onUbah: (tempat: string) => void }) {
  return (
    <section className="kartu">
      <label htmlFor="tempat" className="font-judul text-2xl leading-tight">
        Makan di mana?
      </label>
      <p id="bantuan-tempat" className="text-sm text-redup">
        Boleh kosong. Kalau diisi, tagihannya gampang dicari di Riwayat.
      </p>
      <input
        id="tempat"
        name="tempat"
        type="text"
        autoComplete="off"
        autoCapitalize="words"
        spellCheck={false}
        enterKeyHint="done"
        maxLength={TEMPAT_MAKS}
        placeholder="Misalnya Warung Bu Tini…"
        aria-describedby="bantuan-tempat"
        value={tempat}
        onChange={(e) => onUbah(e.target.value)}
        className="bidang mt-3"
      />
    </section>
  )
}
