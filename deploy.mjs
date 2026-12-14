#!/usr/bin/env node
// Deploy MilestoneProof to GenLayer Studionet.
// Usage: PRIVATE_KEY=0x... node deploy.mjs
import { readFileSync } from "node:fs";
import { createAccount, createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";

if (!process.env.PRIVATE_KEY) {
  console.error("Set PRIVATE_KEY to a throwaway Studionet key (Studio faucet).");
  process.exit(1);
}

const code = readFileSync(new URL("./milestone_proof.py", import.meta.url), "utf8");
const account = createAccount(process.env.PRIVATE_KEY);
const client = createClient({ chain: studionet, account });

// Studionet charges execution fees; estimate and attach them explicitly.
const estimate = await client.estimateTransactionFees();
const hash = await client.deployContract({
  account,
  code,
  args: [],
  fees: {
    distribution: estimate.distribution,
    messageAllocations: estimate.messageAllocations,
    feeValue: estimate.feeValue,
  },
});
console.log("deploy tx:", hash);
const receipt = await client.waitForTransactionReceipt({
  hash,
  interval: 5000,
  retries: 60,
});
console.log("contract:", receipt.data?.contract_address ?? receipt.to_address);
