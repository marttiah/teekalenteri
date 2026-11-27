#!/usr/bin/env node
/**
 * Sends a cozy vintage Finnish morning reminder email for December 1–24 at 07:00 EET.
 * Designed for GitHub Actions (.github/workflows/daily-reminder.yml).
 *
 * Supported providers (checked in order):
 *   1. Gmail SMTP (recommended — no custom domain needed):
 *        GMAIL_USER, GMAIL_APP_PASSWORD, REMINDER_TO_EMAIL, [REMINDER_BCC_EMAIL]
 *   2. Resend API (requires verified domain to email external recipients):
 *        RESEND_API_KEY, REMINDER_TO_EMAIL, [REMINDER_BCC_EMAIL], [REMINDER_FROM_EMAIL]
 *
 * Optional:
 *   CALENDAR_URL (defaults to https://marttiah.github.io/teekalenteri/)
 *   FORCE_DAY (1..24 for manual test runs)
 */

function getHelsinkiDateParts() {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Helsinki',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const [year, month, day] = fmt.format(new Date()).split('-').map(Number);
  return { year, month, day };
}

const DAILY_LINES = [
  'Joulukuun ensimmäinen teeluukku odottaa lämpimänä!',
  'Uusi talviaamu, uusi teetarina maailmalta.',
  'Kiehauta vesi ja kurkista päivän peltipurkkiin.',
  'Hetki rauhaa ja höyryävää teetä päivän alkuun.',
  'Viides luukku on auennut — mitä tuoksuja tänään löytyy?',
  'Hyvää itsenäisyyspäivää ja lämmintä teehetkeä!',
  'Seitsemäs luukku on valmis avattavaksi.',
  'Uusi aamu ja kahdeksas teeseikkailu odottaa.',
  'Yhdeksännen päivän peltipurkki kutsuu teehetkeen.',
  'Kymmenes luukku on auki — muista myös makupäiväkirja!',
  'Pieni pysähdys talvipäivän keskelle kuuman kupin äärellä.',
  'Puoliväli lähestyy! Kahdestoista teeluukku odottaa.',
  'Hyvää Lucian päivää! Kolmastoista teeluukku on auennut.',
  'Neljästoista peltipurkki ja uusi tuoksujen maailma.',
  'Viidestoista luukku odottaa avaajaansa.',
  'Kuudestoista talvinen teehetki on nyt auki.',
  'Seitsemästoista luukku kutsuu hengähtämään hetkeksi.',
  'Viikko jouluun! Kahdeksastoista teeluukku on avautunut.',
  'Yhdeksästoista peltipurkki odottaa kuumaa vettä.',
  'Kymmenen kertaa kaksi — kahdeskymmenes luukku on auki!',
  'Talvipäivänseisaus! Lämpöä vuoden lyhyimpään päivään.',
  'Kaksi yötä aattoon — kahdeskymmenestoinen luukku odottaa.',
  'Jouluaaton aatto ja toiseksi viimeinen teeyllätys!',
  'Hyvää joulua! Jouluaaton 24. luukku on nyt auki ✨',
];

function buildEmailHtml(day, calendarUrl) {
  const line = DAILY_LINES[day - 1] || 'Päivän teeluukku on nyt avautunut!';
  return `<!DOCTYPE html>
<html lang="fi">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px;background-color:#15281f;font-family:Georgia,'Times New Roman',serif;color:#2a2118;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;margin:0 auto;background-color:#f7f0e0;border:2px solid #c9a45c;border-radius:12px;overflow:hidden;">
    <tr>
      <td style="padding:36px 32px 28px;text-align:center;border-bottom:1px solid #decba4;">
        <div style="font-size:12px;letter-spacing:3px;text-transform:uppercase;color:#8b2635;font-family:sans-serif;margin-bottom:10px;">
          Teekalenteri · Joulukuun ${day}. päivä
        </div>
        <h1 style="margin:0 0 12px;font-size:28px;font-weight:normal;color:#1d372b;line-height:1.25;">
          Luukku ${day} on nyt auki
        </h1>
        <p style="margin:0;font-size:17px;line-height:1.6;color:#5c4b3b;font-style:italic;">
          ${line}
        </p>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 32px 36px;text-align:center;">
        <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#3d3023;">
          Etsi kultainen teepurkki numero <strong>${day}</strong>, avaa päivän kuvitus ja käynnistä haudutusajastin.
        </p>
        <a href="${calendarUrl}" style="display:inline-block;padding:14px 30px;background-color:#8b2635;color:#f7f0e0;text-decoration:none;border-radius:999px;font-family:sans-serif;font-size:14px;letter-spacing:1.2px;text-transform:uppercase;border:1px solid #c9a45c;">
          Avaa luukku ${day}
        </a>
        <p style="margin:26px 0 0;font-size:12px;color:#8a765d;">
          Théhuoneen 24 teen talvinen makumatka
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildEmailText(day, calendarUrl) {
  const line = DAILY_LINES[day - 1] || 'Päivän teeluukku on nyt avautunut!';
  return [
    `Teekalenteri · Joulukuun ${day}. päivä`,
    '',
    `Luukku ${day} on nyt auki!`,
    line,
    '',
    `Etsi kultainen teepurkki numero ${day}, avaa päivän kuvitus ja käynnistä haudutusajastin:`,
    calendarUrl,
  ].join('\n');
}

async function sendViaGmail({ user, appPassword, to, bcc, subject, html, text }) {
  const nodemailer = (await import('nodemailer')).default;
  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user,
      pass: appPassword.replace(/\s+/g, ''),
    },
  });

  const info = await transporter.sendMail({
    from: `"Teekalenteri" <${user}>`,
    to,
    ...(bcc ? { bcc } : {}),
    subject,
    text,
    html,
  });
  return info.messageId;
}

async function sendViaResend({ apiKey, from, to, bcc, subject, html, text }) {
  const payload = {
    from,
    to: [to],
    ...(bcc ? { bcc: [bcc] } : {}),
    subject,
    text,
    html,
  };
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Resend API virhe (${res.status}): ${body}`);
  }
  const data = await res.json();
  return data.id;
}

async function main() {
  const overrideDay = process.env.FORCE_DAY ? Number(process.env.FORCE_DAY) : null;
  const { month, day: today } = getHelsinkiDateParts();
  const day = overrideDay || (month === 12 ? today : null);

  if (!day || day < 1 || day > 24) {
    console.log(`Tänään ei ole joulukuun 1.–24. päivä (Helsinki: kk=${month}, pv=${today}). Muistutusta ei lähetetä.`);
    return;
  }

  const toEmail = (process.env.REMINDER_TO_EMAIL || '').trim();
  const bccEmail = (process.env.REMINDER_BCC_EMAIL || '').trim();
  const calendarUrl = (process.env.CALENDAR_URL || 'https://marttiah.github.io/teekalenteri/').trim();

  const gmailUser = (process.env.GMAIL_USER || '').trim();
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').trim();
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  const resendFrom = (process.env.REMINDER_FROM_EMAIL || 'Teekalenteri <onboarding@resend.dev>').trim();

  if (!toEmail) {
    console.log('Sähköpostimuistutus ei ole vielä käytössä (REMINDER_TO_EMAIL puuttuu GitHub Secrets -asetuksista). Ohitetaan.');
    return;
  }

  const subject = `☕ Luukku ${day} on nyt auki — päivän teehetki odottaa!`;
  const html = buildEmailHtml(day, calendarUrl);
  const text = buildEmailText(day, calendarUrl);

  if (gmailUser && gmailPass) {
    const msgId = await sendViaGmail({
      user: gmailUser,
      appPassword: gmailPass,
      to: toEmail,
      bcc: bccEmail,
      subject,
      html,
      text,
    });
    console.log(`Aamumuistutus lähetetty Gmaililla luukulle ${day}! (id: ${msgId})`);
    return;
  }

  if (resendKey) {
    const msgId = await sendViaResend({
      apiKey: resendKey,
      from: resendFrom,
      to: toEmail,
      bcc: bccEmail,
      subject,
      html,
      text,
    });
    console.log(`Aamumuistutus lähetetty Resendillä luukulle ${day}! (id: ${msgId})`);
    return;
  }

  console.log('Sähköpostimuistutus odottaa tunnistetietoa (lisää GMAIL_APP_PASSWORD tai RESEND_API_KEY GitHub Secrets -asetuksiin). Ohitetaan.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
