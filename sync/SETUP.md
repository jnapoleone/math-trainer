# Set up progress sync (about 10 minutes, once)

Sync keeps your progress the same on your phone and computer. It goes to a private Google Sheet that only you own.

## 1. Make the Sheet and paste the script

1. Create a new Google Sheet, for example "Math Trainer progress".
2. Go to **Extensions → Apps Script**.
3. Delete what's in `Code.gs` and paste in all of [`sync/Code.gs`](Code.gs) from this repo. Save.

## 2. Choose a sync key

The key is a password that stops anyone else from writing to your Sheet.

1. Make up a random key of **at least 16 characters**, using only letters and numbers (for example, generate one in your password manager). Save it in your password manager.
2. In Apps Script, open **Project Settings** (the gear icon) → **Script properties** → **Add script property**.
3. Name it `SYNC_KEY`, paste your key as the value, and save.

## 3. Deploy the web app

1. Click **Deploy → New deployment**. Pick type **Web app**.
2. Set **Execute as: Me** and **Who has access: Anyone**. "Anyone" means the app can reach the script without a Google login. The script refuses every request that doesn't carry your key.
3. Click **Deploy**, allow the permissions it asks for, and copy the **Web app URL** (it ends in `/exec`).
4. Optional check: open the URL in a browser. You should see `{"ok":true,"app":"math-trainer",...}`.

## 4. Connect the app

1. On your phone, open Math Trainer → **Settings** (gear icon) → **Sync between devices**.
2. Paste the web app URL and your key, then tap **Connect**.
3. To add another device, tap **Copy setup link for another device** and open that link on the other device. The link contains your key, so send it only to yourself, and don't post it anywhere.

## Updating the script later

If `sync/Code.gs` changes, paste the new version into Apps Script. Then go to **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**. Editing the existing deployment keeps the same URL, so your devices keep working.

## What's in the Sheet

- **state**: cell A1 holds your progress as JSON (lessons done, review schedule, answers per day). The app merges each device's copy into it.
- **log**: one row per answer: time, a random device id, which question, right or wrong. Handy for spotting weak spots later.
