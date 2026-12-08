# How to install the OpenSwissManager desktop app on macOS (Apple Silicon)

For Apple Silicon Macs (M1 and later). The desktop app is a native Tauri
application — **OpenSwissManager**, a local tool for creating and managing chess
tournaments (Swiss, round-robin, knockout).

## Option 1: disk image (.dmg)

1. Open the
   [downloads page](https://hieudoanm.github.io/open.swiss.manager/downloads/)
   and download **Desktop → macOS (Silicon) → .dmg** —
   `desktop-swiss-manager-aarch64-apple-darwin.dmg`.
2. Open the `.dmg`, drag **OpenSwissManager** into **Applications**.
3. Launch it from Applications (or Spotlight).

## Option 2: zipped app (.app.zip)

1. Download `desktop-swiss-manager-aarch64-apple-darwin.app.zip` from the
   [latest release](https://github.com/hieudoanm/open.swiss.manager/releases/latest).
2. Unzip it and move **OpenSwissManager.app** into **Applications**.

## Gatekeeper

The app is unsigned, so the first launch may be blocked:

- Right-click **OpenSwissManager** → **Open** → **Open** in the dialog, or
- Run `xattr -dr com.apple.quarantine /Applications/OpenSwissManager.app` in
  Terminal.

## Notes

- Tournament data is stored locally in a SQLite database — there is no account
  and nothing leaves your machine.
- To update, download the new `.dmg`/`.app.zip` and replace the app in
  Applications.
