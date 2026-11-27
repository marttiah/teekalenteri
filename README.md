# Teekalenteri · 24 talvista teehetkeä

Interaktiivinen joulukalenterinettisivu kumppaniksi **Théhuoneen (Helsinki)** 24 teen teekalenterille.

## Ominaisuudet
- **Oikea AES-256-GCM-salaus selaimessa**: Kaikki teetiedot (`vault/teas.enc`) ja kaikki 24 vintage-kuvitusta (`vault/day-01.enc`…`day-24.enc`) on salattu 256-bittisellä AES-GCM-avaimella. Julkisessa repositoriossa ei ole lainkaan salaamattomia kuvia tai tekstejä.
- **Kaksi erillistä salasanaa (envelope encryption)**:
  - **Kalenterisalasana**: Avaa kalenterin normaalitilassa, jossa luukut 1–24 avautuvat Suomen ajassa (`Europe/Helsinki`) 1.–24.12.
  - **Esikatselusalasana**: Avaa esikatselutilan, jossa kaikki 24 luukkua ovat heti avattavissa ja mukana on päivämääräsimulaattori.
- **Teekohtainen haudutusajastin**: Automaattinen veden lämpötila, haudutusaika, pikavalinnat, uudelleenhaudutusvinkit ja lempeä Web Audio -teekello.
- **Makupäiväkirja & tähtiarviointi**: 1–5 tähden arviointi, pikatunnelmat, muistiinpanot, suodatus sekä JSON-varmuuskopiointi.
- **Joulun Teekirja (PDF) & Théhuoneen teesuositukset**: Luo suoraan selaimesta koko sivuston vintage-teeman mukainen ~30-sivuinen A4-muistokirja (PDF), jossa on kansisivu, 24 kuvituksen galleria, makuprofiili, jokaiselle teelle oma täysikokoinen kuvitettu sivu arvioineen sekä 8 henkilökohtaista teesuositusta Théhuoneen valikoimasta omien arvostelujen perusteella. Tukee myös varmuuskopion (`.json`) tuontia.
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

## Aamumuistutuksen käyttöönotto sähköpostilla (1.–24.12. klo 07.00)

Ajastettu työnkulku (`.github/workflows/daily-reminder.yml`) ajaa joka aamu **1.–24.12. klo 07.00 Suomen aikaa** (`05:00 UTC`). Sähköpostiosoitteet säilytetään yksityisesti GitHubin salaisuuksissa (**Settings → Secrets and variables → Actions**):

### Helpoin tapa: Gmail SMTP (ei vaadi omaa verkkotunnusta)
1. Ota Google-tililläsi käyttöön 2-vaiheinen vahvistus (jos ei jo ole) ja luo **sovellussalasana** (App Password) osoitteessa [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords) (nimi esim. `Teekalenteri`).
2. Lisää repositoryn **Repository secrets** -asetuksiin:
   - `GMAIL_USER`: Lähettäjän Gmail-osoite
   - `GMAIL_APP_PASSWORD`: 16-merkkinen Google-sovellussalasana
   - `REMINDER_TO_EMAIL`: Vastaanottajan sähköpostiosoite
   - `REMINDER_BCC_EMAIL`: *(valinnainen)* Piilokopion (BCC) osoite
   - `CALENDAR_URL`: Julkaistun kalenterisivun osoite (`https://marttiah.github.io/teekalenteri/`)
3. Testaa lähetys heti: **Actions → Aamumuistutus sähköpostilla (1.–24.12.) → Run workflow** ja syötä kenttään `force_day` esimerkiksi `1`.

*(Halutessasi voit käyttää myös Resend-palvelua asettamalla `RESEND_API_KEY` ja `REMINDER_FROM_EMAIL` verifioidulla domainilla.)*
