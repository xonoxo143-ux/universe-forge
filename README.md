# Universe Forge — public edition

A self-contained browser research and construction environment using the Universe project's C8 JavaScript correspondence. No server, API key, account, private knowledge vault, local model, or ChatGPT session required. GitHub Actions verifies and deploys the static site.

## What works

- Compose new bounded games from a declarative intention: positions, objects, resource state, conditions, effects, triggers and outcomes.
- Execute the resulting world, inspect its producing relationships and verify replay.
- Construct Schwarzschild null-geodesic simulations and vary mass, rays and observer markers.
- Retrieve attributed public Wikipedia references (when the provider is reachable); extract narrowly supported relation definitions and use them as graph operations.
- Run the browser Relature language subset.

## Boundaries

This is a research prototype, not general natural-language game generation, general intelligence or a self-modifying system. The compiler uses explicit clauses and the existing C8 transition correspondence; arithmetic and game conditions are host contracts. Web extraction is narrow, and references are not automatically verified facts. Web access is subject to external availability; no user or private vault data is uploaded. The public edition contains only selected source and a public capability catalog; it does not synchronize with private development.

## Development

Run \`node tests/check.js\`, then serve the \`web/\` directory with any static HTTP server. The browser can export its state and evidence. No build dependencies.

Source provenance: machine.js is the existing Program 77 portable C8 correspondence; physics.js ports the Program 77 null-geodesic calculation. planner.js ports the bounded public-source relation extractor and adds a declarative planner; game.js and language.js are public-edition adapters. No claim of universal equivalence to the private runtime.

## Verification and related work

[Public verification record](https://xonoxo143-ux.github.io/universe-forge/verification.txt). [OpenAI Universe](https://github.com/openai/universe) is a related historical environment/agent architecture, not a dependency of Forge.
