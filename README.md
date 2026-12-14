# MilestoneProof — grant milestones, judged on-chain

**MilestoneProof** is a complete GenLayer application for grant programs,
DAOs, and funders. A team submits a milestone with the acceptance criteria
agreed with its funder and a public evidence URL. GenLayer validators read
the evidence, an LLM judges whether the work was actually delivered, and
consensus stores a neutral verdict on-chain:

`delivered` · `partial` · `not_delivered` · `inconclusive`
(with a 0–100 confidence score and a one-sentence reason)

No screenshots, no self-reported updates, no single trusted reviewer.

## Live deployment (Studionet)

- **Intelligent Contract:** [`0xEB03Fc2997175d35DbC5BEb70948ec4007CDe87D`](https://explorer-studio.genlayer.com/address/0xEB03Fc2997175d35DbC5BEb70948ec4007CDe87D)
- **Deploy tx:** `0x3f2728c7a590903651daa86103e023b025cfcb080924f86c93ed866e6d4d3acd`
- **Sample judgment:** milestone `genlayer-docs-milestone` →
  **delivered, confidence 82** (tx
  `0xcabc7a2708f2043ae2f2c9b409cf51e6fbad0e85f4d48279b19646d750567feb`).
  Validators rendered the live GenLayer docs and agreed the page explains
  Intelligent Contracts and AI-validator consensus.

## The app

`index.html` is a dependency-free web app (serve it from GitHub Pages or any
static host):

- Loads **live verdicts** from the deployed contract with `genlayer-js`
  (`get_ids` + `get_milestone`) and renders verdict, confidence, reason,
  criteria, and evidence link for each judged milestone.
- A **submission builder**: enter id, title, criteria, and evidence URL and
  it prepares the exact `submit.mjs` command. Signing stays with the user's
  own throwaway Studionet key — the page never sees a private key.

## Architecture

```
Team ──submit_milestone(id, title, criteria, evidence_url)──▶ MilestoneProof
                                                                 │  leader renders
                                                                 │  evidence page,
                                                                 │  LLM judges → JSON
                                              validators re-read evidence,
                                              re-judge independently, agree
                                              only on same verdict ±25 conf.
                                                                 │
Funder / DAO ◀── get_milestone(id) ── verdict + confidence + reason on-chain
```

Why this needs GenLayer: “was this milestone delivered?” is a subjective
judgment over unstructured web evidence. A normal contract cannot decide
it; a single AI API cannot be trusted with it. The equivalence principle
makes the decision neutral and reproducible: consensus is taken on a small
normalized record (fixed verdict enum + clamped confidence), never on free
text, and every validator independently re-reads the evidence.

Safety: evidence and criteria are treated as untrusted data (prompt-injection
guard), invalid LLM output raises instead of being stored, evidence must be
`https://`, inputs are length-limited, and judged milestone ids are final.

## Run it

```bash
# Frontend: open index.html, or serve the folder
python3 -m http.server 8000

# Judge a milestone (throwaway Studionet key, Studio faucet)
npm install genlayer-js@2.2.0
PRIVATE_KEY=0x... CONTRACT=0xEB03Fc2997175d35DbC5BEb70948ec4007CDe87D \
  node submit.mjs my-id "My milestone" \
  "Acceptance criteria, at least 20 characters" https://example.com/evidence

# Redeploy your own instance
PRIVATE_KEY=0x... node deploy.mjs

# Static contract checks
python3 test_contract.py
```

## Files

- `index.html` — web app (live verdicts + submission builder)
- `milestone_proof.py` — the Intelligent Contract (pinned GenVM runner)
- `deploy.mjs` / `submit.mjs` — Studionet deploy + submit scripts
- `test_contract.py` — dependency-free contract checks (13 passing)

## What's next

- Wallet-connect submission directly from the web app
- Funder-defined criteria templates and multi-evidence submissions
- Optional escrow release keyed to a `delivered` verdict

MIT licensed.
