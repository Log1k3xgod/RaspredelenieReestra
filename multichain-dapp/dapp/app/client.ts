import { createWalletClient, createPublicClient, custom, http } from "viem";
import { sepolia } from "viem/chains";
import "viem/window";

export function ConnectPublicClient() {
  let transport;
  if (typeof window !== "undefined" && window.ethereum) {
    transport = custom(window.ethereum);
  } else {
    transport = http();
  }

  const publicClient = createPublicClient({
    chain: sepolia,
    transport: transport,
  });

  return publicClient;
}

export function ConnectWalletClient() {
  let transport;
  if (typeof window !== "undefined" && window.ethereum) {
    // EIP-1193 Ethereum Provider JavaScript API
    transport = custom(window.ethereum);
  } else {
    const errorMessage =
      "Web3 wallet is not installed. Please install MetaMask or another web3 wallet.";
    throw new Error(errorMessage);
  }

  const walletClient = createWalletClient({
    chain: sepolia,
    transport: transport,
  });

  return walletClient;
}

// Запрашивает доступ к кошельку и переключает его на Sepolia,
// иначе viem откажется отправлять транзакцию из-за несовпадения chainId.
export async function RequestAccount() {
  const walletClient = ConnectWalletClient();
  const [address] = await walletClient.requestAddresses();
  if ((await walletClient.getChainId()) !== sepolia.id) {
    await walletClient.switchChain({ id: sepolia.id });
  }
  return { walletClient, address };
}
