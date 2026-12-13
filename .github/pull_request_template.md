## Summary
Describe the experiment release or platform improvement included in this Pull Request.

## Governance & Security Checklist
- [ ] `npm run verify:governance` passes locally and in CI (zero secrets, valid HTML isolation, valid catalog paths)
- [ ] `npm run check` (governance + tests + typecheck + build) succeeds cleanly
- [ ] Standalone HTML experiments live inside `public/experiments/<id>/index.html` and run cleanly inside the sandboxed iframe
- [ ] Tested on Cloudflare Pages Preview URL (desktop & mobile) before merging to `main`
