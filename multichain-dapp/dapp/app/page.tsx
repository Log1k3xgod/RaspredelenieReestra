import TokenComponent from "./tokenComponent";
import TransactionComponent from "./transactionComponent";
import WalletComponent from "./walletComponent";
import WethComponent from "./wethComponent";

export default function Home() {
  return (
    <main className="min-h-screen">
      <div className="flex flex-col items-center justify-center py-8">
        <h1 className="text-2xl font-bold">Multichain dApp · Sepolia</h1>
        <WalletComponent />
        <TransactionComponent />
        <TokenComponent />
        <WethComponent />
      </div>
    </main>
  );
}
