// Wallet Standard only. Slush registers itself; this file never loads a wallet SDK of its own.
const SIGN = "sui:signAndExecuteTransaction";
const SIGN_BLOCK = "sui:signAndExecuteTransactionBlock";
const CONNECT = "standard:connect";
const DISCONNECT = "standard:disconnect";
const EVENTS = "standard:events";

export function shortAddress(address) {
  const text = String(address || "");
  if (text.length < 12) return text;
  // Addresses keep the 0x and four hex digits on each side.
  if (text.startsWith("0x")) return `${text.slice(0, 6)}…${text.slice(-4)}`;
  return `${text.slice(0, 4)}…${text.slice(-4)}`;
}

export function explainWallet(error) {
  const message = String(error?.message || error || "").toLowerCase();
  if (message.includes("reject") || message.includes("denied") || Number(error?.code) === 4001) {
    return "The wallet closed the request.";
  }
  if (message.includes("failed to fetch") || message.includes("did not load")) {
    return "The wallet library did not load. You can still play.";
  }
  return "The wallet did not connect. Try again.";
}

function isSuiWallet(wallet) {
  const features = wallet?.features || {};
  if (!features[SIGN] && !features[SIGN_BLOCK]) return false;
  const chains = wallet.chains || [];
  if (!chains.length) return true;
  return chains.some((chain) => String(chain).startsWith("sui:"));
}

function pickAccount(wallet, accounts, testnetChain) {
  const list = accounts || wallet?.accounts || [];
  if (!list.length) return null;
  const onTestnet = list.find((account) => (account.chains || []).includes(testnetChain));
  if (onTestnet) return onTestnet;
  const onSui = list.find((account) => (
    (account.chains || []).some((chain) => String(chain).startsWith("sui:"))
  ));
  return onSui || list[0];
}

export function createWallet() {
  let api = null;
  let testnetChain = "sui:testnet";
  let session = null;
  let loadError = "";
  let started = false;
  const watched = new Set();
  const listeners = new Set();

  function snapshot() {
    return {
      connected: Boolean(session),
      address: session?.address || "",
      name: session?.wallet?.name || "",
      loadError,
    };
  }

  function emit() {
    for (const listener of listeners) listener(snapshot());
  }

  function adopt(wallet, account) {
    if (!account?.address) return false;
    session = { wallet, account, address: account.address };
    emit();
    return true;
  }

  function clearIfCurrent(wallet) {
    if (session?.wallet !== wallet) return;
    session = null;
    emit();
  }

  function applyAccounts(wallet, accounts) {
    if (session?.wallet !== wallet) return;
    const next = pickAccount(wallet, accounts, testnetChain);
    if (!next) {
      session = null;
      emit();
      return;
    }
    if (next.address !== session.address || next !== session.account) {
      session = { wallet, account: next, address: next.address };
      emit();
    }
  }

  function watch(wallet) {
    if (!wallet || watched.has(wallet)) return;
    watched.add(wallet);
    const feature = wallet.features?.[EVENTS];
    if (!feature?.on) return;
    feature.on("change", (properties) => {
      if (!properties || !Object.prototype.hasOwnProperty.call(properties, "accounts")) return;
      applyAccounts(wallet, properties.accounts || []);
    });
  }

  function restore() {
    if (session) return;
    const ready = list().filter((item) => (item.wallet.accounts || []).length > 0);
    if (ready.length !== 1) return;
    const account = pickAccount(ready[0].wallet, ready[0].wallet.accounts, testnetChain);
    adopt(ready[0].wallet, account);
  }

  function list() {
    const wallets = api?.get?.() || [];
    return wallets.filter(isSuiWallet).map((wallet) => ({
      name: String(wallet.name || "Sui wallet"),
      wallet,
    }));
  }

  return {
    async start() {
      if (started) return;
      started = true;
      try {
        const mod = await import("@mysten/wallet-standard");
        testnetChain = mod.SUI_TESTNET_CHAIN;
        api = mod.getWallets();
        api.on("register", (...wallets) => {
          for (const wallet of wallets) watch(wallet);
          restore();
          emit();
        });
        api.on("unregister", (...wallets) => {
          for (const wallet of wallets) clearIfCurrent(wallet);
          emit();
        });
        for (const item of list()) watch(item.wallet);
        restore();
        emit();
      } catch {
        loadError = "The wallet library did not load. You can still play.";
        emit();
      }
    },
    list,
    snapshot,
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    label() {
      return session ? shortAddress(session.address) : "Connect Wallet";
    },
    session() {
      if (!session) return null;
      return {
        wallet: session.wallet,
        account: session.account,
        address: session.address,
      };
    },
    async connect(wallet) {
      let account = pickAccount(wallet, wallet.accounts, testnetChain);
      if (!account) {
        const feature = wallet.features?.[CONNECT];
        if (!feature?.connect) throw new Error("This wallet cannot connect.");
        const result = await feature.connect();
        account = pickAccount(wallet, result?.accounts?.length ? result.accounts : wallet.accounts, testnetChain);
      }
      if (!adopt(wallet, account)) throw new Error("The wallet did not share an address.");
      watch(wallet);
      return snapshot();
    },
    async disconnect() {
      const wallet = session?.wallet;
      session = null;
      emit();
      const feature = wallet?.features?.[DISCONNECT];
      if (!feature?.disconnect) return;
      try {
        await feature.disconnect();
      } catch (error) {
        const message = String(error?.message || "").toLowerCase();
        if (message.includes("reject") || message.includes("denied") || Number(error?.code) === 4001) return;
        throw error;
      }
    },
  };
}
