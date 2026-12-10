# Verbum · vocaboli EN · FR · ES

App per il telefono (PWA) per studiare i vocaboli di inglese, francese e spagnolo di una classe terza di liceo linguistico.

- **Voci**: 2448 parole di base tra le più usate (livello B1) in 20 argomenti, ognuna con traduzione nelle tre lingue, sinonimi (≈), contrari (≠) ed esempi tradotti. Le linguette EN / FR / ES sul bordo destro cambiano lingua.
- **Aggiungi**: scrivi una parola italiana, premi **Copia richiesta**, incollala nella chat di Claude e riporta la risposta con **Incolla risposta**: tutti i campi si compilano da soli. Non serve una chiave API. Puoi anche scrivere a mano, e correggere tutto prima di salvare.
- **Interroga**: «Come si dice?» (vedi l'italiano, scrivi la traduzione) e «Come si scrive?» (ascolti la parola e la scrivi). Un errore solo di accento conta come sbagliato, ma viene segnato in blu e spiegato; gli errori gravi sono in rosso. Le parole sbagliate tornano prima (ripasso a scatole di Leitner).
- **Interrogazioni** in sei modi: come si dice, come si scrive (dettato), completa la frase, cosa vuol dire (verso l'italiano), sinonimi e contrari, verbi (paradigmi inglesi, présent e participe passé, presente e pretérito). Si può scegliere tutto il vocabolario, un argomento, una lista o i propri errori. «Cosa vuol dire» e «Sinonimi e contrari» contano per l'obiettivo del giorno ma non spostano la memoria.
- **Liste per le verifiche**, con data e conteggio di parole sicure e da ripassare.
- **Molte parole insieme**: si incolla l'elenco, quelle già nel vocabolario entrano subito nella lista, le altre si chiedono a Claude (20 per volta).
- **Studio**: obiettivo giornaliero e giorni di fila, i propri errori, le voci segnalate, i falsi amici.
- **Segnala errore** su ogni voce, per correggerla in seguito.
- **Sincronizzazione automatica** con il repository privato (disattivabile in Opzioni).
- **PWA completa**: installabile (pulsante in Impostazioni o banner del browser), scorciatoie «Interroga» e «Aggiungi» dall'icona, funziona offline (tranne la chat di Claude e la sincronizzazione), avvisa quando esce una nuova versione.

Quando pubblichi modifiche, aumenta `VERSION` in `sw.js`: sui telefoni comparirà «Nuova versione · Aggiorna».

## Pubblicare su GitHub Pages

1. Il codice va nel repository **pubblico** `sbarbaorama/verbum` (Pages gratuito richiede un repo pubblico; il codice non contiene dati personali).
2. Dalla cartella del progetto:

   ```powershell
   git add -A
   git commit -m "Prima versione"
   git remote add origin https://github.com/sbarbaorama/verbum.git
   git push -u origin main
   ```

3. Su GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → main / (root)**.
4. Dopo un minuto l'app è su `https://sbarbaorama.github.io/verbum/`. Aprila dal telefono: su Android compare «Installa»; su iPhone, in Safari, tocca **Condividi → Aggiungi alla schermata Home**.

## Repository privato per i dati

1. I dati vanno nel repository **privato** `sbarbaorama/verbum-data` (già precompilato in Impostazioni).
2. Crea un token: GitHub → Settings → Developer settings → **Fine-grained tokens** → Generate new token. Repository access: *Only select repositories* → `verbum-data`. Permissions → Repository → **Contents: Read and write**. Scadenza a scelta.
3. Nell'app, **Impostazioni**: incolla il token e premi **Salva**.
4. **Sincronizza ora** salva le tue parole e i progressi in `vocabolario.json` nel repo privato (e unisce quello che c'è già, così puoi usare più dispositivi).
5. **Copia il vocabolario base nel repository** crea `base-vocab.json` nel repo privato: da lì puoi modificarlo o ampliarlo e poi, sul telefono, premere **Aggiorna il vocabolario base dal repository**.

Il token resta salvato solo nel browser del telefono (localStorage), mai nel codice.

## Costi

Nessuna chiave API e nessun costo aggiuntivo: le parole nuove si completano con la chat di Claude del proprio abbonamento (o a mano).

## Aggiornare il vocabolario base nel codice

Il vocabolario ha due fonti: le prime 101 voci in forma compatta in `tools/build_base.py`, e le altre in `tools/vocab/*.jsonl` (una voce per riga, in JSON). La lista delle parole italiane di partenza è `tools/wordlist.txt`. Aggiungi o correggi le voci, cambia `VERSION` in `tools/build_base.py` e rigenera il JSON:

```powershell
python tools/build_base.py
```

Al prossimo avvio l'app vede la nuova versione e la carica. Le parole che hai aggiunto tu non vengono toccate.

## Provare in locale

```powershell
python -m http.server 8777
```

Poi apri `http://localhost:8777`.

## Struttura

| File | Contenuto |
|---|---|
| `index.html`, `css/app.css` | interfaccia |
| `js/app.js` | viste: voci, voce, interrogazione, aggiungi/modifica, impostazioni |
| `js/store.js` | dati locali, ripasso Leitner, unione dei dati sincronizzati |
| `js/grade.js` | correzione delle risposte (articoli, accenti, sinonimi) |
| `js/paste.js` | richiesta da copiare in Claude e lettura della risposta |
| `js/ui.js`, `js/quiz.js`, `js/study.js` | parti comuni, interrogazioni, pagine di studio |
| `js/exercises.js` | come si costruiscono e si correggono gli esercizi |
| `data/verbs.json`, `data/false-friends.json` | verbi e falsi amici (si rigenerano con `python tools/build_extra.py`) |
| `tests/` | prove automatiche: `node --test tests/*.test.mjs` |
| `js/sync.js` | sincronizzazione con il repository GitHub privato |
| `sw.js`, `manifest.webmanifest`, `icons/` | installazione e funzionamento offline |
| `data/base-vocab.json` | vocabolario base (generato da `tools/build_base.py` e `tools/vocab/`) |
| `PRODUCT.md`, `DESIGN.md`, `.impeccable/` | contesto di prodotto e design (Impeccable) |
