# Contributing to Interactive Lab

Thank you for your interest in contributing to **Interactive Lab**!

## How to Contribute an Experiment

You can contribute either a **standalone single-file HTML experiment** or a **modular React/WebGL simulation**:

1. Fork the repository and create a feature branch:
   ```bash
   git checkout -b feat/lab-your-experiment
   ```
2. Add your simulation:
   - **Standalone HTML Lab:** Place it at `public/experiments/<experiment-id>/index.html` (must stay under 2 MB, avoid external trackers, and run cleanly inside the sandboxed iframe).
   - **React/Canvas Lab:** Place an isolated module under `src/experiments/<experimentName>/`.
3. Register or activate the metadata in `src/domain/experiments.ts`.
4. Run all verification and governance gates locally before opening a Pull Request:
   ```bash
   npm run check
   ```

   Or step by step:
   ```bash
   npm run verify:governance
   npm test
   npm run typecheck
   npm run build
   ```
5. Open a Pull Request describing the simulation and how you tested it on desktop and mobile.

## Engineering Guidelines

- Keep simulations lightweight and procedural so they load fast across phones and laptops.
- Support both mouse and touch (`PointerEvent`) interactions without hijacking page scroll outside full-screen stages.
- Never hardcode API keys, tokens, or unverified third-party tracking scripts.
- Respect `prefers-reduced-motion` and ensure smooth fallback performance on integrated GPUs.

## Commit & Release Standards

- **Conventional Commits:** Prefix commits clearly using `feat(lab): ...`, `fix: ...`, `docs: ...`, `refactor: ...`, or `chore: ...`.
- **Pull-Request-Only Merges:** Never push directly to `main`; every change must pass `Governance & Build Gate` and `CODEOWNERS` review.
- **Semantic Versioning (`SemVer`):** Releases are tagged `vMAJOR.MINOR.PATCH` and logged in [CHANGELOG.md](CHANGELOG.md).
- **Code of Conduct:** All contributors agree to abide by [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
