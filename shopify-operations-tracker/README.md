# StorePilot Ledger

StorePilot Ledger is a Google Apps Script web app backed by Google Sheets. It tracks Shopify store capital, payouts, product costs, ad spend, subscriptions, debts, and currency conversions reported in MAD.

## How the project is connected

There are three separate pieces:

1. **This local folder** contains the source files you edit.
2. **The Apps Script project** receives the `.gs`, `.html`, and manifest files when you run `clasp push`.
3. **The Google spreadsheet** stores the tracker data. The Apps Script project must be bound to that spreadsheet.

The root `.clasp.json` identifies the Apps Script project and its parent spreadsheet. Current connection:

- Spreadsheet ID: `1C9HnQ8bJ4PwuFC6M2fPsh8Z1qVDJn-g-UYjUjt6MCXY`
- Apps Script project ID: `1TYyUZSkVzPsDqMC7B9p_9mPBZRzd1hM-StNDwTnNIaI_TpGiv8IresRs`

Keep `.clasp.json` in the project root. If you connect a different spreadsheet, create or open its **bound** Apps Script project first, then update the IDs in `.clasp.json` before pushing. Never point the config at a production spreadsheet by accident.

## First-time setup on a Windows computer

Install Node.js LTS if `node` and `npm` are unavailable. Then open Command Prompt or PowerShell and install clasp:

```bat
npm install --global @google/clasp
clasp --version
```

Sign in with the Google account that can edit the spreadsheet and Apps Script project:

```bat
clasp login
```

Complete Google authorization in the browser. From the tracker folder, verify the connection and upload the project files:

```bat
cd C:\projects\said\shopify-operations-tracker
clasp status
clasp push
```

If clasp reports **Skipping push** even though this is a newly connected project and the remote project has no work to preserve, use `clasp push --force` once to seed it. Force replaces the remote Apps Script source files with the local upload set; confirm the project ID first. Later, use ordinary `clasp push` and review any overwrite prompt.

Open the bound spreadsheet and its Apps Script editor with:

```bat
clasp open-container
clasp open-script
```

`open-container` opens the spreadsheet; `open-script` opens the code editor. If `open-container` says `Parent ID not set`, check that `.clasp.json` has the correct `parentId` and that the Apps Script project is actually bound to the spreadsheet.

## Initialize the spreadsheet

For normal setup, open **Setup & data** from the sidebar, then choose **Run first-time setup**. It creates the tracker tabs and headers, then fetches exchange rates; no spreadsheet IDs or other settings are needed in the app. After setup, the button is replaced with a ready status.

If you prefer to initialize from the Apps Script editor, choose the function in the toolbar dropdown and click **Run**:

1. `createStorePilotSheets()` — creates or repairs the tracker tabs and headers.
2. `migrateStorePilotSchema()` — adds new columns to an existing tracker without shifting or deleting rows.
3. `fetchStorePilotExchangeRates()` — fetches the current CAD/AUD/GBP reference rates into the spreadsheet.
4. Optional: `createStorePilotFxTrigger()` — schedules daily rate refreshes.
5. Optional: `createStorePilotReminderTrigger()` — schedules upcoming-bill reminders.

Google will request the Apps Script permissions the first time you run functions. Review and authorize them in Google's prompt. On the **Setup & data** page, **Load demo data** appends five sample stores and related finance records so the dashboard charts can be previewed, even when the tracker already has user records. Existing rows are preserved. Running the seed again reports that demo data is already present instead of creating another copy. **Erase demo data** removes only seed-tagged rows and removes a demo store only when no remaining records use it.

## Deploy and open the app

After the source is pushed and spreadsheet setup is complete, in Apps Script:

1. Select **Deploy → New deployment**.
2. Choose **Web app** as the deployment type.
3. Set **Execute as** and **Who has access** for your intended use.
4. Click **Deploy**, complete any authorization prompt, and open the web app URL.

When changing code later, run `clasp push`, then update the deployment through **Deploy → Manage deployments → Edit** (or create a new deployment) and refresh the web app URL. A code push alone does not necessarily update an existing deployed version.

## Daily development loop

1. Edit `.gs` or `.html` files in this folder.
2. Run the local checks below when you want a quick code check.
3. Run `clasp status` and confirm the configured project is the intended one.
4. Run `clasp push` to upload the Apps Script files.
5. Update the web app deployment if required, then refresh and check the affected screen.

The upload includes root `.gs` and `.html` files plus `appsscript.json`. `.claspignore` excludes local-only folders and documentation such as `src/`, `tests/`, `tasks/`, and `.codex/`. The Bash helper `upload-to-appscript.sh` just runs `clasp push`; use it in Git Bash or WSL. In Command Prompt or PowerShell, run `clasp push` directly.

## Local checks

```bat
npm test
```

The tests run against pure finance logic. They do not exercise Apps Script services, Google Sheets, or the deployed browser UI.

## UI testing

Use the deployed web app URL while signed into an account allowed by the deployment. Check navigation, forms, tables, dashboard filters, empty states, and narrow-screen layout. Use a test spreadsheet with demo data for end-to-end testing. Browser checks against Apps Script are needed to verify `google.script.run` and spreadsheet-backed behavior.

Each data area has its own sidebar screen and table. The store and month selectors in the top bar apply across the lists; the search field on each table searches only that list. Use the rows-per-page selector and page controls to move through longer histories. Add actions open a dialog, and successful saves refresh the displayed data. Processing appears while a request is running; brief completion notices fade away, while errors stay visible until replaced.

On phones, open the navigation with the menu button in the top bar; it closes after choosing a screen, tapping outside it, or pressing Escape. Setup, demo data, and refresh actions are on the **Setup & data** page, not in the navigation drawer or dashboard. Dashboard charts use SVG fallbacks when Chart.js is unavailable, and show an empty state when the selected period has no chart data.

## Safety and data

- Start with a test spreadsheet. `createStorePilotSheets()` preserves unrelated tabs and existing rows.
- `fillStorePilotDemoData()` is for a blank test spreadsheet and will refuse to mix demo rows into existing store/transaction data.
- Avoid uploading real customer, payment, or Shopify production data until the test flow is verified.
- Keep credentials and OAuth tokens out of this repository and the README.
- The app uses the public Frankfurter endpoint for reference exchange rates; manual rates remain available when needed.
