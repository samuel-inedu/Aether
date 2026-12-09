# Runbook: nightly backups and restore

Workflow: `.github/workflows/backup.yml` (02:23 UTC daily, or run it by hand from the Actions tab).
It dumps `aether-prod`, test-restores the dump into a throwaway Postgres and compares row counts,
encrypts it with `age`, uploads it as a release to the **private** repo `samuel-inedu/aether-backups`,
and keeps 14 daily + 8 weekly (Sunday) backups. The plaintext dump never leaves the runner.

## One-time setup (Samuel only; Claude never sees these values)

1. **Private repo:** create `samuel-inedu/aether-backups` on GitHub, private, empty.
2. **age key pair** (on your own computer; https://github.com/FiloSottile/age):
   `age-keygen -o aether-backup-key.txt`
   - The file holds the **private** key: store it in your password manager and one offline copy. Never commit it, never paste it into chat, never add it to GitHub.
   - The line starting `# public key: age1...` is the **public** key.
3. **Token for the backup repo:** GitHub → Settings → Developer settings → Fine-grained tokens →
   repository access *only* `aether-backups`, permission **Contents: Read and write**. Expiry 1 year (calendar reminder).
4. **Secrets** in `samuel-inedu/Aether` → Settings → Secrets and variables → Actions:
   | Secret | Value |
   |---|---|
   | `SUPABASE_DB_URL_SESSION_POOLER` | aether-prod → Connect → Session pooler connection string (with the DB password) |
   | `AGE_PUBLIC_KEY` | the `age1...` public key |
   | `BACKUP_REPO_TOKEN` | the fine-grained token from step 3 |
   | `SUPABASE_URL_PROD`, `SUPABASE_PUBLISHABLE_KEY_PROD` | for keep-awake (Project Settings → API) |
   | `SUPABASE_URL_STAGING`, `SUPABASE_PUBLISHABLE_KEY_STAGING` | same, for staging |
5. Run the workflow once by hand (Actions → backup → Run workflow) and check a release appears.

## Full manual restore (do once now, record it in DECISIONS.md; repeat every quarter)

1. Download the newest `.pgc.age` from the `aether-backups` releases.
2. Decrypt: `age -d -i aether-backup-key.txt -o restore.pgc aether-prod-<stamp>.pgc.age`
3. Start a clean local database: `npm run db:start` (or a fresh Supabase project for a real recovery).
4. Restore: `pg_restore -d "postgresql://postgres:postgres@127.0.0.1:54322/postgres" --no-owner --no-privileges --clean --if-exists --schema=public --schema=auth restore.pgc`
5. Check: row counts in `profile`, `artifact`, `event` match the release's date; sign in as a known user.
6. Delete `restore.pgc` (it holds personal data).
7. Add a line to `docs/DECISIONS.md`: date, backup used, time taken, anything that went wrong.

## If something fails

- **Missing secrets:** the first step names them; add them as above.
- **Row counts differ:** the backup is *not* uploaded. Read `restore.log` in the run; usually an extension
  or schema the throwaway image lacks. Fix before the next night; the previous backups are untouched.
- **Supabase project paused:** keep-awake should prevent it; unpause in the dashboard, then rerun.
