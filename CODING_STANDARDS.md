# Coding standards

Maintainers load `repo-workflow` and read its `references/coding-standards.md` for review. Apply these local contracts in addition:

- Keep behavior primitives under `src/components/ui`. Compose shared primitives elsewhere rather than importing their behavior libraries directly.
- Use shared Tailwind spacing utilities and named CSS spacing tokens, not inline or arbitrary spacing overrides. Keep catalog tailoring out of distributed components.
- Review installed source against its pinned release, not the latest catalog. Run `npm run build`, `npm test`, the applicable browser journey, and `npm run test:install` when the registry contract changes.
- Preserve the MIT notices alongside copied code. Before release, inspect both the Git diff and `dist`, not just the rendered page.
