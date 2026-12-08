## OpenSwissManager — latest build

A Swiss-system chess tournament manager in Rust: Dutch-style pairing,
Buchholz / Sonneborn-Berger / average tiebreaks, round-robin support,
and a SQLite-backed store — plus a Tauri desktop app and a landing site.

### Download

| Platform            | Asset                                           |
| ------------------- | ----------------------------------------------- |
| Linux x86_64        | `cli-swiss-manager-x86_64-unknown-linux-gnu`    |
| Linux ARM64         | `cli-swiss-manager-aarch64-unknown-linux-gnu`   |
| macOS Apple Silicon | `cli-swiss-manager-aarch64-apple-darwin`        |
| macOS Intel         | `cli-swiss-manager-x86_64-apple-darwin`         |
| Windows x86_64      | `cli-swiss-manager-x86_64-pc-windows-msvc.exe`  |
| Windows ARM64       | `cli-swiss-manager-aarch64-pc-windows-msvc.exe` |

Desktop bundles (Tauri) are published per target as
`desktop-swiss-manager-<target-triple>.{dmg,app.zip,deb,rpm,AppImage,msi,-setup.exe}`.

### Quick start

```sh
swiss-manager new Open --rounds 7
swiss-manager add 1 "Player One" --rating 2400
swiss-manager pair 1
swiss-manager result 1 1 "Player One" "Player Two" 1
swiss-manager standings 1
```

### Documentation

- [README](https://github.com/hieudoanm/open.swiss.manager#readme)
- [CONTRIBUTING](https://github.com/hieudoanm/open.swiss.manager/blob/master/CONTRIBUTING.md)
