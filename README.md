# Mini Attendance Monitoring System (AMS)

A frontend-only, mobile-first attendance app that reads compatible NFC employee ID cards with the Web NFC API. Records stay in the browser through LocalStorage. There is no database or backend.

## Features

- IN / OUT attendance modes with a blue or red header
- NFC scanning through `NDEFReader` after an explicit Start NFC Scan action
- Parsing of NDEF text records for full name and employee number
- Manual employee profile fallback when a card does not contain readable employee data
- Duplicate IN/OUT protection
- Local attendance history, CSV export, and confirmed history clearing
- Compatibility, permission, and card-read error handling

## Requirements

- Node.js 20.19+ or 22.12+
- For NFC scanning: Chrome on an NFC-enabled Android phone, NFC turned on, and HTTPS (or localhost during development)

Web NFC reads **NDEF-compatible tags only**. Many company RFID cards expose only a serial number and cannot provide a name or employee number. In that case the app does not invent employee details; you can save a local profile and confirm it after a scan.

Attendance records are stored only on the current device and browser. They are not synchronized across devices.

## Installation

```bash
npm install
npm run dev
```

Open the local URL shown in the terminal. NFC permission prompts require a user click on **Start NFC Scan**.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and create a production build |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run attendance, storage, CSV, and NFC unit tests |
| `npm run lint` | Run Oxlint |

## How attendance works

Default status is **OUT**.

1. Choose **IN** or **OUT**. Changing the mode does not create a record.
2. Tap **Start NFC Scan** and allow NFC access.
3. Hold a compatible card near the phone.
4. If the card contains a readable name and employee number, attendance is processed with that identity.
5. If the card is detected but employee data is missing, the app reports the incomplete read. You may then confirm the saved profile as a fallback.
6. If the employee is already IN and you scan IN, the app shows **Already Logged In** and does not add another record. The same rule applies to OUT.

## Local data

LocalStorage keys:

- `ams.profile` — full name and employee number
- `ams.status` — current IN or OUT status
- `ams.history` — attendance transactions with name, employee number, type, date, time, and timestamp

Use **Export CSV** to download the history. Use **Clear** to delete history after confirmation.

## Deploy to Vercel

1. Push this project to a Git repository.
2. Import the repository in [Vercel](https://vercel.com).
3. Use the default Vite settings:
   - Framework Preset: Vite
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Deploy. Vercel serves the app over HTTPS, which Web NFC requires.

No `vercel.json` file is required for this single-page app.

After deployment, open the site in Chrome on Android, start an NFC scan, and grant permission when prompted.

## Project structure

```text
src/
  components/     UI pieces
  hooks/          Clock, NFC scanner, attendance state
  types/          Shared TypeScript interfaces
  utils/          Attendance, NFC, CSV, LocalStorage helpers
```

## Limitations

- Desktop browsers, iPhone Safari, and Firefox do not support Web NFC.
- NFC must be enabled on the phone.
- Cards that are not NDEF-formatted cannot share employee text with this app.
- Clearing site data removes the local profile and attendance history.
