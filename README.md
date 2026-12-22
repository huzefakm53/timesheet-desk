# timesheet-desk

A small, no-build, offline weekly time tracker that runs in the browser. No server, no install, and no data leaves your machine.

Features: weekly timesheet, RFS budget dashboard, incident (INC) list, Jira epic import, CSV export, JSON backup/restore.

## Run it

Clone, then open `index.html` in a browser. That's it.

Out of the box it shows **sample data** from `samples/timedata.sample.js`.

## Use your own data

Everything personal lives in `data/`, which is gitignored.

1. Copy `samples/timedata.sample.js` to `data/timedata.js` and replace it with your weeks and RFS list (same shape: `window.RAW = { weeks: [...], rfs: [...] }`). It overrides the sample automatically.
2. Optional: copy `samples/config.sample.js` to `data/config.js` and set your ServiceNow host so INC links open correctly.

## Importing

- **Incidents (ServiceNow)**: Incidents tab, Import INC, choose the exported CSV (needs `number`, `short_description`, `assigned_to`, `priority`, `state`, `opened_at`, `made_sla`).
- **Jira epics**: Incidents tab, Import Jira, choose the Jira CSV export. Epics whose summary contains an RFS number are matched to RFS entries; Done epics mark the RFS completed.

## Where your edits are stored

Edits made in the UI are saved in the **browser's localStorage**, not in a file. They are tied to the browser and file path, and are lost if browser data is cleared. Use **Backup** (header button) regularly and **Restore** to bring them back. To make weeks permanent, add them to `data/timedata.js`.

## Privacy

`data/`, spreadsheets, CSVs and backups are gitignored. Don't commit real timesheets or incident exports.
