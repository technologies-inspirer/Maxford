# Releasing to the server

Push to `main`. GitHub runs `.github/workflows/ci.yml`; when it passes, the server picks the commit up within a
few minutes, builds it, backs up the database, updates it and switches over. If the new version does not answer,
the previous one is put back. Pull requests are tested but never deployed.

The server only reads from GitHub. Nothing on GitHub can run commands on it.

## On the server (`E:\Maxford`)

| What | Where |
|---|---|
| Services | `MaxfordApp` (website and API), `MaxfordPostgres` |
| Scheduled tasks | `\Maxford\Release` (every 3 minutes), `\Maxford\Backup` (02:00) |
| Settings and passwords | `shared\.env` |
| Logs | `logs\deploy.log`, `logs\MaxfordApp.*.log`, `pgdata\log\` |
| Backups | `backups\` |

- **Go back to an earlier version:** `deploy\deploy.ps1 -Sha <commit>`, then revert it on `main` too, or the next
  run deploys `main` again. Database changes are not undone; restore a `before-release` backup if one must be.
- **Retry a failed release:** `deploy\deploy.ps1 -Sha <commit>`.
- **Stop automatic releases:** disable the `\Maxford\Release` task.
- `deploy.ps1` and `backup.ps1` run from `E:\Maxford\deploy`; changing them here does not change the server's
  copies until they are copied there.

First-time setup of a server: `setup-server.ps1` (its header says what to put in place first).
