# Daily Experiment Release Folder

Drop each standalone HTML experiment here on its release day:

```text
public/experiments/
├── 002-light-bender-lab/index.html
├── 003-ferrofluid-lab/index.html
├── 004-time-freeze-studio/index.html
└── ...
```

## 3-Step Release Workflow

1. Place the standalone `.html` experiment at `public/experiments/<experiment-id>/index.html`.
2. Activate the catalog entry and verify security checks:
   ```bash
   npm run activate:lab -- <experiment-id>
   npm run verify:governance
   ```
3. Open a Pull Request — GitHub Actions verifies the Governance & Build Gate and Cloudflare Pages generates a live preview before merging to `main`.
