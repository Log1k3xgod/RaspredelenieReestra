import { test as base, expect } from "@playwright/test";
import {
  createPublicClient,
  createWalletClient,
  http,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";

// Тестовая замена MetaMask: в страницу подставляется window.ethereum (EIP-1193),
// а запросы обрабатываются в Node. Подпись делает локальный тестовый ключ,
// всё остальное уходит в настоящую сеть Sepolia через публичный RPC.
const privateKey = process.env.TEST_PRIVATE_KEY as Hex;
if (!privateKey) throw new Error("TEST_PRIVATE_KEY is not set (see .env.test.local)");

export const account = privateKeyToAccount(privateKey);
const transport = http(process.env.SEPOLIA_RPC_URL);
export const publicClient = createPublicClient({ chain: sepolia, transport });
const signer = createWalletClient({ account, chain: sepolia, transport });

// нетипизированный проброс произвольного JSON-RPC запроса
const rpcRequest = publicClient.request as (args: {
  method: string;
  params: unknown[];
}) => Promise<unknown>;

type TxParams = { to?: Hex; value?: Hex; data?: Hex; gas?: Hex };

async function handle(method: string, params: unknown[] = []) {
  switch (method) {
    case "eth_requestAccounts":
    case "eth_accounts":
      return [account.address];
    case "eth_chainId":
      return `0x${sepolia.id.toString(16)}`;
    case "wallet_switchEthereumChain":
      return null;
    case "eth_sendTransaction": {
      const tx = params[0] as TxParams;
      return signer.sendTransaction({
        to: tx.to,
        data: tx.data,
        value: tx.value ? BigInt(tx.value) : undefined,
        gas: tx.gas ? BigInt(tx.gas) : undefined,
      });
    }
    default:
      return rpcRequest({ method, params });
  }
}

export const test = base.extend({
  page: async ({ page }, provide) => {
    await page.exposeFunction("__ethRequest", (method: string, params: unknown[]) =>
      handle(method, params),
    );
    await page.addInitScript(() => {
      const w = window as unknown as {
        ethereum: unknown;
        __ethRequest: (m: string, p?: unknown[]) => Promise<unknown>;
      };
      w.ethereum = {
        isTestWallet: true,
        request: ({ method, params }: { method: string; params?: unknown[] }) =>
          w.__ethRequest(method, params ?? []),
        on: () => {},
        removeListener: () => {},
      };
    });
    await provide(page);
  },
});

export { expect };
