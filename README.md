# Claude Browser

Browser basato su Electron (Chromium) che Claude può controllare tramite un connettore MCP integrato.

## Provarlo su PC
1. Installa Node.js (https://nodejs.org)
2. Nella cartella del progetto: `npm install` poi `npm start`
3. Per creare i file finali: `npm run dist` (nella cartella `dist`)

## Compilare con GitHub Actions
1. Carica tutti i file di questa cartella in un repository GitHub (compresa la cartella `.github`)
2. Vai nella scheda Actions, scegli "Build" e premi "Run workflow"
3. A fine lavoro, in fondo alla pagina del run trovi i file da scaricare (exe e AppImage)

## Collegare Claude
Nelle impostazioni del browser trovi indirizzo e token del connettore.
Indirizzo: http://127.0.0.1:3939/mcp, con intestazione `Authorization: Bearer <token>`.
Strumenti: list_tabs, open_url, search, close_tab, activate_tab, read_page, screenshot, click, type, history.

Attenzione: il connettore ascolta solo in locale. Non esporlo su internet senza proteggerlo.
