# Contributing to SafarNamma

For the January event, start with the [challenge guide](docs/cherrypick/README.md). For other changes, search existing issues and discuss larger proposals first.

## Run locally

Fork [CherryPick-Student-Projects/SafarNamma](https://github.com/CherryPick-Student-Projects/SafarNamma), clone your fork and start a branch from current main, for example `git switch -c fix/explore-retry`. Use Python 3.12 and Node 22 to match CI.

From the repository root in one terminal:

```sh
cd backend
python -m venv .venv
# PowerShell
.\.venv\Scripts\Activate.ps1
# On macOS or Linux use this instead
# source .venv/bin/activate
python -m pip install -r requirements-dev.txt
python -m uvicorn main:app --reload --port 8000
```

Check http://127.0.0.1:8000/docs. Leave DATABASE_URL unset for local SQLite. A new database can be empty. Use disposable data for manual tests.

In a second terminal from the repository root:

```sh
cd frontend
npm ci
npm run dev
```

Open the Vite URL, usually http://localhost:5173. Consult each app's .env.example for integrations such as Google sign-in. Keep real credentials out of Git, screenshots and browser code. Check staged files before committing.

## Verify and submit

- In `frontend`, run `npm run test`, `npx tsc -p tsconfig.app.json --noEmit`, `npm run build` and `npm run lint`. Record any existing failures separately. Check UI changes with a keyboard and at 375px and desktop widths.
- In the activated `backend` environment run `python -m pytest tests -q`. The fixtures create a temporary SQLite database.
- For docs, follow your own instructions and check links. For fixes, show how the bug reproduces and include a regression test.
- Keep commits focused, using prefixes like `feat:`, `fix:`, `test:` or `docs:`. Push your branch to your fork and open a PR against the issue repository's main branch.
- Link the issue, describe the outcome and attach check results. Respond to review comments with a change or a reasoned explanation. Avoid unrelated formatting and generated files.
