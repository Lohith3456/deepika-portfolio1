# Deepika Mothukuri — Portfolio

A fast, dependency-free portfolio site. All content lives in **`data.js`** — you never need to touch any other file.

## Files
| File | What it is |
|---|---|
| `index.html` | Page structure |
| `styles.css` | Design |
| `app.js` | Renders content + the hidden editor |
| `data.js` | **All your content** (the only file you ever update) |
| `profile.jpg` | Your photo (replace with a new file of the same name to change it) |
| `resume.pdf` | Your résumé (same — replace to update) |

---

## 1 · Deploy to GitHub Pages (one time, ~5 minutes)

1. Create a GitHub account (if you don't have one) at github.com.
2. Click **New repository** → name it exactly: `YOURUSERNAME.github.io` (e.g. `deepikam.github.io`) → keep it **Public** → Create.
3. On the empty repo page click **uploading an existing file** → drag in ALL 6 files from this folder → **Commit changes**.
4. Wait 1–2 minutes. Your site is live at **`https://YOURUSERNAME.github.io`** 🎉

(If you named the repo something else, go to **Settings → Pages → Source: Deploy from a branch → main → Save**, and your URL will be `https://YOURUSERNAME.github.io/REPONAME/`.)

## 2 · Activate the contact form (one time)

The form uses the free FormSubmit.co service — no account needed.

1. Open your live site, fill the form once yourself, and send it.
2. FormSubmit emails **mothukurideepika100@gmail.com** a confirmation link — click **Activate**.
3. Done. Every future submission lands in that inbox (check spam the first time).

To change the destination inbox later: edit it in the editor's **Profile** tab ("Contact-form deliveries go to").

## 3 · Editing content later — no coding

1. Open your live site and **click your photo 3 times quickly**.
2. Enter the password. **Default: `deepika123` — change it on day one** (editor → **Password** tab).
3. Edit anything: add skills, new jobs, metrics, reorder, delete. You'll see a live preview instantly (only on your device — visitors still see the old version).
4. Click **Download data.js**.
5. Go to your GitHub repo → **Add file → Upload files** → drop the new `data.js` in → **Commit changes**.
6. 1–2 minutes later the changes are live for everyone.

### About that password (honest note)
This is a static site with no server, so the password protects the **editor screen**, not the site's files — a determined techie could open the editor UI. That's okay: **they still can't change your live site**, because publishing requires uploading to GitHub, and only your GitHub login can do that. Worst case, someone sees an edit screen that goes nowhere. Your real key is your GitHub password — keep that strong.

### Changing photo or résumé
Upload a new `profile.jpg` or `resume.pdf` to the repo (same filenames) → Commit. That's it.

## Test locally (optional)
In this folder run: `python3 -m http.server 8080` → open http://localhost:8080
(The editor needs `localhost` or `https` — opening index.html directly as a file won't allow password unlock in some browsers.)
