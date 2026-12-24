# Porsche 924 editor

Interaktívny 3D model Porsche 924 s editorom a jazdou po púšti. Beží v prehliadači, nič sa neinštaluje.

## Spustenie

- **Najjednoduchšie:** otvor `porsche-924-editor-offline.html` dvojklikom. Je to celý editor v jednom súbore a funguje aj bez internetu.
- **Zdrojová verzia:** otvor `index.html`. Priečinok `lib` musí zostať vedľa neho.

## Čo je v priečinku

| Súbor | Obsah |
|---|---|
| `index.html` | Rozhranie a vzhľad |
| `model.js` | Karoséria, motor, pohon, podvozok |
| `detail.js` | Interiér a detaily motorového priestoru |
| `kit.js` | Výbava, zostavy, pneumatiky, hmotnosti |
| `app.js` | Editor, materiály, svetlo, export |
| `drive.js` | Jazda, fyzika, zvuk motora |
| `projekty/` | Zostavy na otvorenie v editore: Súbor > Otvoriť projekt |
| `lib/` | Knižnica three.js 0.147 (licencia MIT, `LICENSE-three.txt`) |

## Ovládanie jazdy

Na dotykovej obrazovke pedálmi a volantom. Na počítači šípkami alebo klávesmi W, A, S, D, brzda aj medzerníkom, koniec klávesom Esc.

## Odkaz na spustenie

Ak má byť editor dostupný cez odkaz, zapni **Settings > Pages**, vyber vetvu `main` a priečinok `/ (root)`. Stránka bude verejná.

## Presnosť

Obrys, okná a podbehy sú odčítané z bočného výkresu, predok a zadok sú upravené podľa fotografií. Mechanické diely majú správne usporiadanie, ale zjednodušené tvary. Hmotnosti a priľnavosť pri jazde sú odhad. Model neslúži na výrobu dielov ani na opravu auta.

Neoficiálny model, nesúvisí so značkou Porsche.
