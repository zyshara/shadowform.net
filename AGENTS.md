# Shadowform development

Read [architecture](docs/architecture.md) and the latest [change notes](docs/changes.md) before cross-app work. Check the working tree and current code before assuming a plan has shipped.

- Scope a change to its tenant. Test the intended host and an unrelated host when changing routing or access.
- Keep credentials in ignored environment files. Never include tokens, personal data or local machine paths in shared documentation.
- For a new project, copy [the project brief](docs/project-template.md) into its own document. Record durable decisions and update the relevant architecture notes when behavior changes.
- Keep unrelated edits out of commits. Pushing main can release all tenants. Follow the deployment checklist in the architecture notes.
