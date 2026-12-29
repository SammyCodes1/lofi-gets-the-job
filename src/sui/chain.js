import { config } from "../../config.js";

// These match job_quest.move. A score outside them aborts and still spends gas.
export const SCORE_RULES = [
  { key: "hunt", label: "Hunt", min: 500, max: 800 },
  { key: "chop", label: "Chop", min: 480, max: 1850 },
  { key: "dish", label: "Dish", min: 300, max: 570 },
];

const SIGN = "sui:signAndExecuteTransaction";
const SIGN_BLOCK = "sui:signAndExecuteTransactionBlock";
const FULLNODE = "https://fullnode.testnet.sui.io:443";

let sdkPromise = null;
let client = null;

function loadSdk() {
  if (!sdkPromise) {
    sdkPromise = Promise.all([
      import("@mysten/sui/grpc"),
      import("@mysten/sui/transactions"),
      import("@mysten/wallet-standard"),
    ]).then(([grpc, transactions, wallet]) => ({
      SuiGrpcClient: grpc.SuiGrpcClient,
      Transaction: transactions.Transaction,
      chain: wallet.SUI_TESTNET_CHAIN,
    })).catch((error) => {
      sdkPromise = null;
      throw error;
    });
  }
  return sdkPromise;
}

async function getClient() {
  const sdk = await loadSdk();
  if (!client) {
    client = new sdk.SuiGrpcClient({
      network: "testnet",
      baseUrl: FULLNODE,
    });
  }
  return { client, sdk };
}

function errorText(error) {
  if (!error) return "";
  if (typeof error === "string") return error;
  return [error.message, error.$kind, error.name].filter(Boolean).join(" ");
}

export function explainChain(error) {
  const message = errorText(error).toLowerCase();
  if (message.includes("reject") || message.includes("denied") || Number(error?.code) === 4001) {
    return "The wallet closed the request. Nothing was minted.";
  }
  if (
    message.includes("insufficientgas") ||
    (message.includes("insufficient") && (message.includes("gas") || message.includes("coin"))) ||
    message.includes("gasbalancetoolow")
  ) {
    return "Not enough SUI for gas. Add testnet SUI, then try again.";
  }
  if (message.includes("moveabort") || message === "moveabort") {
    return "The kitchen turned this mint down. Check the scores and try again.";
  }
  if (message.includes("did not land")) {
    return "The mint did not land. Try again in a moment.";
  }
  if (
    message.includes("failed to fetch") ||
    message.includes("failed to resolve") ||
    message.includes("network") ||
    message.includes("timeout") ||
    message.includes("unavailable") ||
    message.includes("did not load")
  ) {
    return "The network did not answer. Check your connection and try again.";
  }
  return "Something went wrong. Try again in a moment.";
}

export function scoreBlock(scores) {
  const lines = [];
  for (const rule of SCORE_RULES) {
    const value = Math.floor(Number(scores?.[rule.key]) || 0);
    if (value < rule.min) lines.push(`${rule.label} needs ${rule.min}.`);
    else if (value > rule.max) lines.push(`${rule.label} is above ${rule.max}.`);
  }
  return lines;
}

function whole(value) {
  const number = Math.floor(Number(value) || 0);
  if (number < 0) return 0;
  return number;
}

export async function readLeaderboard() {
  let response;
  try {
    const { client: sui } = await getClient();
    response = await sui.getObject({
      objectId: config.leaderboardId,
      include: { json: true },
    });
  } catch (error) {
    throw new Error(explainChain(error));
  }
  const entries = response?.object?.json?.entries;
  if (!Array.isArray(entries)) throw new Error("The leaderboard did not come back.");
  return entries.slice(0, 10).map((row) => ({
    player: String(row?.player || ""),
    total: whole(row?.total),
  }));
}

function badgeIdFrom(body) {
  const types = body?.objectTypes || {};
  const changes = body?.effects?.changedObjects || [];
  for (const change of changes) {
    if (change?.idOperation !== "Created") continue;
    const typeName = String(types[change.objectId] || "");
    if (typeName.endsWith("::job_quest::CookBadge")) return change.objectId;
  }
  return "";
}

async function submit(sdk, session, scores) {
  const tx = new sdk.Transaction();
  tx.setSender(session.account.address);
  tx.moveCall({
    target: `${config.packageId}::job_quest::mint_badge`,
    arguments: [
      tx.object(config.leaderboardId),
      tx.pure.u64(whole(scores.hunt)),
      tx.pure.u64(whole(scores.chop)),
      tx.pure.u64(whole(scores.dish)),
      tx.object.clock(),
    ],
  });
  const modern = session.wallet.features?.[SIGN];
  const legacy = session.wallet.features?.[SIGN_BLOCK];
  const input = { account: session.account, chain: sdk.chain };
  if (modern?.signAndExecuteTransaction) {
    return modern.signAndExecuteTransaction({ ...input, transaction: tx });
  }
  // Older wallets still call serialize() on the same Transaction instance.
  if (legacy?.signAndExecuteTransactionBlock) {
    return legacy.signAndExecuteTransactionBlock({ ...input, transactionBlock: tx });
  }
  throw new Error("This wallet cannot send a Sui transaction.");
}

export async function mintBadge(session, scores) {
  const lines = scoreBlock(scores);
  if (lines.length) throw new Error(lines.join(" "));
  if (!session?.account?.address || !session.wallet) {
    throw new Error("A Sui wallet is needed to mint this badge.");
  }
  let sdk;
  try {
    sdk = (await getClient()).sdk;
  } catch (error) {
    throw new Error(explainChain(error));
  }
  let signed;
  try {
    signed = await submit(sdk, session, scores);
  } catch (error) {
    throw new Error(explainChain(error));
  }
  const digest = String(signed?.digest || "");
  if (!digest) throw new Error("The wallet did not return a transaction.");
  let waited;
  try {
    const { client: sui } = await getClient();
    waited = await sui.waitForTransaction({
      digest,
      include: { effects: true, objectTypes: true },
      timeout: 20000,
    });
  } catch (error) {
    throw new Error(explainChain(error));
  }
  const body = waited?.$kind === "Transaction" ? waited.Transaction : null;
  if (!body || (body.status && body.status.success !== true)) {
    const failed = waited?.FailedTransaction;
    throw new Error(explainChain(body?.status?.error || failed?.status?.error || "The mint did not land."));
  }
  return { digest, badgeId: badgeIdFrom(body) };
}
