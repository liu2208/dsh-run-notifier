# dsh-run-notifier

Desktop and in-page notices for DeepSeek Harness (DSH) sessions that finish a turn or wait for your confirmation.

[中文说明](README.zh-CN.md)

## What it does

- Adds a **Run notifier** entry to the left sidebar and a settings page in the main column.
- **Turn finished**: after a turn completes, waits about 0.8 s to confirm no next turn starts immediately, then shows a notice.
- **Turn ended with an error**: notifies when the model or a tool fails, output reaches its limit, or the turn is blocked. User-initiated stops stay quiet.
- **Waiting for confirmation**: tool approvals, `ask_user_question`, plan review, and other blocking waits lasting about 1.2 s. Auto-approved requests stay quiet.
- **Deep PTC is always skipped**: Deep PTC already has its own desktop popups and sounds. This plugin never duplicates them and does not read or modify their state.
- **Mode coverage**: other modes are handled by default. If another popup plugin covers a mode later, mark that mode as skipped in the settings page.
- **Clicking a notice** brings DSH to the foreground and opens the matching session. It never approves or answers in place.
- **Popup behavior**: always show or only when DSH is in the background; 5 / 8 / 12 second duration; hover pauses auto-dismiss; notices are queued with a remaining count. No sound in v1.
- **Platform fallback**: Windows Desktop gets a system-level bottom-right popup. Web and other platforms use an in-page notice stack (up to 3 at a time).
- **Recent notices**: the last 20 records and skip reasons update automatically when popup state changes. Two test buttons are included.
- **Bilingual**: the settings page follows the DSH locale. The client syncs the current language to the host so desktop popups and in-page notices use the same language.

## Install

### From a local checkout

1. Place this directory somewhere stable, for example `D:\plugins\dsh-run-notifier`.
2. In DSH open **Plugins**, choose **Add plugin**, and select that directory.
3. Enable **dsh-run-notifier** and refresh or reopen DSH if the sidebar entry is not visible yet.

The bundle targets DSH `^0.4.0-rc.2`.

## Use

1. Click **Run notifier** in the left sidebar.
2. Keep the master switch on.
3. Finish a turn or trigger a confirmation in a non-Deep-PTC session.
4. Use **Test finished notice** / **Test waiting notice** in the Recent notices card to check placement and styling.
5. In **Mode coverage**, `deep-ptc` is locked as skipped. Toggle other modes on or off as needed.

## Configuration

Settings changed in the sidebar page are stored at:

```text
$DSH_HOME/storages/dsh-run-notifier/settings.json
```

If `DSH_HOME` is not set, the default is `~/.dsh`.

The DSH desktop process name defaults to `DeepSeek Harness`. If your desktop build uses another process name, set:

```text
DSH_RUN_NOTIFIER_APP_NAME=<process name without .exe>
```

## Limitations

- System-level popups require Windows Desktop. Web and non-Windows platforms fall back to in-page notices.
- DSH has no global registry for "this mode already has popups", so the plugin excludes `deep-ptc` by preset ID and exposes a per-mode skip list for other modes.
- Only primary sessions are considered. Sessions whose `origin` is `subagent` or `side` are ignored.
- Notice content never includes question text, tool arguments, or file contents.
- The first version is silent.

## Development

```powershell
node --check index.mjs
node --check lib/core.mjs
node --check lib/store.mjs
node --check lib/popup.mjs
node --check client.js
node test/core.test.mjs
node test/popup.test.mjs
node test/host.test.mjs
node test/client-static.test.mjs
pwsh -File test/helper-smoke.ps1
```

## License

MIT. See [LICENSE](LICENSE).

## Disclaimer

This is an unofficial community plugin. It is not affiliated with, endorsed by, or sponsored by DeepSeek. “DeepSeek Harness” and “DSH” are used only to describe compatibility.

## Acknowledgements

- The DeepSeek Harness plugin documentation and public extension APIs.
- `dsh-deep-ptc-mode` (MIT) for reference on desktop popup interaction conventions. No code from that project is bundled here; Deep PTC sessions are excluded by preset ID.
