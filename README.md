# Teekalenteri · 24 talvista teehetkeä

Interaktiivinen joulukalenterinettisivu kumppaniksi **Théhuoneen (Helsinki)** 24 teen teekalenterille.

## Ominaisuudet
- **Oikea AES-256-GCM-salaus selaimessa**: Kaikki teetiedot (`vault/teas.enc`) ja kaikki 24 vintage-kuvitusta (`vault/day-01.enc`…`day-24.enc`) on salattu 256-bittisellä AES-GCM-avaimella. Julkisessa repositoriossa ei ole lainkaan salaamattomia kuvia tai tekstejä.
- **Kaksi erillistä salasanaa (envelope encryption)**:
  - **Kalenterisalasana**: Avaa kalenterin normaalitilassa, jossa luukut 1–24 avautuvat Suomen ajassa (`Europe/Helsinki`) 1.–24.12.
  - **Esikatselusalasana**: Avaa esikatselutilan, jossa kaikki 24 luukkua ovat heti avattavissa ja mukana on päivämääräsimulaattori.
- **Teekohtainen haudutusajastin**: Automaattinen veden lämpötila, haudutusaika, pikavalinnat, uudelleenhaudutusvinkit ja lempeä Web Audio -teekello.
- **Makupäiväkirja & tähtiarviointi**: 1–5 tähden arviointi, pikatunnelmat, muistiinpanot, suodatus, tulostettava muistokirja sekä JSON-varmuuskopiointi.
- **Purkkijärjestys**: Valittavissa sekä järjestys `1–24` että fyysisen 6×4-peltipurkkilaatikon mukainen sekoitettu järjestys.
- **Valinnainen päivittäinen aamumuistutus sähköpostilla**: GitHub Actions -ajastus 1.–24.12. klo 07:00 Suomen aikaa.

---

## Omien salasanojen asettaminen (`npm run rekey`)

Voit vaihtaa sekä kalenterin että esikatselutilan salasanat milloin tahansa ilman salaamattomia lähdetiedostoja. Skripti luo samalla kokonaan uuden 256-bittisen pääavaimen ja uudelleensalaa kaikki `vault/*.enc`-tiedostot:

```bash
npm run rekey
git add vault/
git commit -m "Vaihda kalenterin salasanat"
git push
```

## Paikallinen esikatselu

```bash
npm run dev
# Avaa selaimessa http://localhost:4173
```

## Aamumuistutuksen käyttöönotto sähköpostilla (valinnainen)

Ajastettu työnkulku (`.github/workflows/daily-reminder.yml`) on valmiina, mutta pysyy automaattisesti pois päältä kunnes lisäät GitHubin salaisuudet (**Settings → Secrets and variables → Actions**):

1. Luo ilmainen tili osoitteessa [resend.com](https://resend.com) (ilmainen taso riittää reilusti).
2. Lisää repositoryyn seuraavat **Repository secrets** -arvot:
   - `RESEND_API_KEY`: Resend API -avain
   - `REMINDER_TO_EMAIL`: Vastaanottajan sähköpostiosoite
   - `REMINDER_FROM_EMAIL`: *(valinnainen)* Esim. `Teekalenteri <onboarding@resend.dev>` tai oma verifioitu osoite
   - `CALENDAR_URL`: Julkaistun kalenterisivun osoite (esim. `https://marttiah.github.io/teekalenteri/`)
3. Voit testata lähetystä heti GitHubin **Actions → Aamumuistutus sähköpostilla → Run workflow** -painikkeesta (anna testiluukun numero kenttään `force_day`).
