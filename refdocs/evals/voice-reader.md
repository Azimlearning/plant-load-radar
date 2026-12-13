# Voice-note reader: live run

Run 2026-12-11. Transcription `gpt-4o-mini-transcribe`, reader `gpt-4o-mini` (OpenAI). Five invented clips spoken by the macOS Malay voice (`data/synthetic/voice-notes.json`); expected readings written with the scripts, before any model heard them. A synthetic voice is clearer than a real site: this shows behaviour, not real accuracy.

| Field | Right |
|---|---|
| customer | 5 of 5 |
| product | 5 of 5 |
| volumeM3 | 5 of 5 |
| neededBy | 5 of 5 |
| reference | 5 of 5 |

Fields shown as Confirmed: 0 (must be 0: a transcript is never better than Inferred).

| Clip | Transcript | Fields |
|---|---|---|
| vn-01 | Assalamualaikum, ini Zaki dari tapak Velquin Residences. Kami perlukan 500 kubik blok AAC 100mm. Hantar hari Jumaat ni. Nombor PO 4417. Terima kasih. | customer ✓; product ✓; volumeM3 ✓; neededBy ✓; reference ✓ |
| vn-02 | Hello, Pelvoro Builders sini. Kami nak 300 kubik AAC 150mm untuk minggu depan. PO nanti saya hantar petang ni ya. | customer ✓; product ✓; volumeM3 ✓; neededBy ✓; reference ✓ |
| vn-03 | Tovely Heights, kami perlukan 800 kubik blok 100 milimeter pada 18 Disember, PO 5530 sudah keluar. | customer ✓; product ✓; volumeM3 ✓; neededBy ✓; reference ✓ |
| vn-04 | Hai, Bravento tanya, boleh supply 250 kubik panel AAC 75mm Isnin depan? Kalau okey saya confirm esok. | customer ✓; product ✓; volumeM3 ✓; neededBy ✓; reference ✓ |
| vn-05 | Elvara Park sini, nak tambah 400 kubik blok 200 milimeter, hantar hari Rabu. Eh, sorry, bukan 400, 450 kubik. | customer ✓; product ✓; volumeM3 ✓; neededBy ✓; reference ✓ |

**Runs differ.** The transcript of a coined name changes from run to run ("Tovely", "Tolvelli", "Tovelle" for Torvelle).
Earlier runs the same day, before the closest-known-name match was added, scored customer 1 and 2 of 5; product 3 of 5
before "panel AAC" and "milimeter" were read. Those fixes are in the shared rules finders, so the text reader gained them too.
