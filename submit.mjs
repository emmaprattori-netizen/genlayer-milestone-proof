#!/usr/bin/env node
// Submit a milestone for judgment and print the on-chain verdict.
// Usage: PRIVATE_KEY=0x... CONTRACT=0x... node submit.mjs <id> <title> <criteria> <evidence_url>
import { createAccount, createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";

const [id, title, criteria, evidenceUrl] = process.argv.slice(2);
if (!process.env.PRIVATE_KEY || !process.env.CONTRACT || !evidenceUrl) {
  console.error(
    "Usage: PRIVATE_KEY=0x... CONTRACT=0x... node submit.mjs <id> <title> <criteria> <evidence_url>",
  );
  process.exit(1);
}

const account = createAccount(process.env.PRIVATE_KEY);
const client = createClient({ chain: studionet, account });
const address = process.env.CONTRACT;

const base = {
  account,
  address,
  functionName: "submit_milestone",
  args: [id, title, criteria, evidenceUrl],
  value: 0n,
};

let hash;
try {
  hash = await client.writeContract(base);
} catch (err) {
  if (!/fee/i.test(String(err?.message ?? err))) throw err;
  const estimate = await client.estimateTransactionFeesForWrite(base);
  hash = await client.writeContract({
    ...base,
    fees: {
      distribution: estimate.distribution,
      messageAllocations: estimate.messageAllocations,
      feeValue: estimate.feeValue,
    },
  });
}
console.log("submit tx:", hash);
await client.waitForTransactionReceipt({ hash, interval: 5000, retries: 60 });

const record = await client.readContract({
  address,
  functionName: "get_milestone",
  args: [id],
});
console.log("verdict record:", record);
