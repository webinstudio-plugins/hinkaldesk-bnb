export async function onRequest(context) {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  };

  if (context.request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const BSC_RPC = "https://bsc-dataseed.binance.org";
  const HINKAL_CORE = "0x7cb60446d7635C68EDf1c568cac74A1f98c1Cfa4";
  const HINKAL_HELPER = "0x22EC8949E47795E01A8e42D60f7681075071fD95";
  const HINKAL_WALLET = "0xb34e79F356aBd059DF1B1ef0A136Db65f6659e49";
  const HINKAL_WRAPPER = "0x0fAb8C78cC588D2dc2B96971685747FC980c08fb";

  async function rpc(method, params) {
    const r = await fetch(BSC_RPC, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params })
    });
    const j = await r.json();
    if (j.error) throw new Error(j.error.message || "RPC error");
    return j.result;
  }

  try {
    const [chainsRes, tokensRes, contractsRes, blockHex, coreCode, helperCode, walletCode, wrapperCode] =
      await Promise.all([
        fetch("https://api.hinkal.io/supported-chains").then((r) => r.json()),
        fetch("https://api.hinkal.io/supported-tokens?chainId=56").then((r) => r.json()),
        fetch("https://api.hinkal.io/contract-addresses").then((r) => r.json()),
        rpc("eth_blockNumber", []),
        rpc("eth_getCode", [HINKAL_CORE, "latest"]).catch(() => "0x"),
        rpc("eth_getCode", [HINKAL_HELPER, "latest"]).catch(() => "0x"),
        rpc("eth_getCode", [HINKAL_WALLET, "latest"]).catch(() => "0x"),
        rpc("eth_getCode", [HINKAL_WRAPPER, "latest"]).catch(() => "0x")
      ]);

    const bscTokens = Array.isArray(tokensRes.tokens)
      ? tokensRes.tokens
      : Array.isArray(tokensRes.data)
      ? tokensRes.data
      : Array.isArray(tokensRes)
      ? tokensRes
      : [];

    const bscContractEntry =
      (contractsRes && contractsRes.addresses && contractsRes.addresses["56"]) || {
        hinkalAddress: HINKAL_CORE,
        hinkalHelperAddress: HINKAL_HELPER
      };

    return new Response(
      JSON.stringify({
        ok: true,
        fetchedAt: new Date().toISOString(),
        apiBase: "https://api.hinkal.io",
        chains: chainsRes.chains || [],
        bscContractAddresses: {
          ...bscContractEntry,
          hinkalWalletAddress: HINKAL_WALLET,
          hinkalWrapperAddress: HINKAL_WRAPPER
        },
        bscTokens,
        onchainBsc: {
          chainId: 56,
          blockNumber: parseInt(blockHex || "0x0", 16),
          hinkalCoreVerified: typeof coreCode === "string" && coreCode.length > 2,
          hinkalHelperVerified: typeof helperCode === "string" && helperCode.length > 2,
          hinkalWalletVerified: typeof walletCode === "string" && walletCode.length > 2,
          hinkalWrapperVerified: typeof wrapperCode === "string" && wrapperCode.length > 2
        }
      }),
      { status: 200, headers: corsHeaders }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: err instanceof Error ? err.message : String(err)
      }),
      { status: 502, headers: corsHeaders }
    );
  }
}
