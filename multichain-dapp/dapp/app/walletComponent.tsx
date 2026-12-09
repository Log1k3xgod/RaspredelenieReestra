"use client";
import { useState } from "react";
import { formatEther } from "viem";
import { ConnectPublicClient, RequestAccount } from "./client";

export default function WalletComponent() {
  const [address, setAddress] = useState("");
  const [balance, setBalance] = useState(BigInt(0));
  const [error, setError] = useState("");

  async function handleClick() {
    try {
      const { address } = await RequestAccount();
      const publicClient = ConnectPublicClient();
      const balance: bigint = await publicClient.getBalance({ address });

      setAddress(address);
      setBalance(balance);
      setError("");
    } catch (error) {
      setError(`Connection failed: ${error}`);
    }
  }

  return (
    <div className="card" data-testid="wallet-card">
      <Status address={address} balance={balance} />
      {error && <p className="result error">{error}</p>}
      <button
        className="px-8 py-2 rounded-md flex flex-row items-center justify-center bg-indigo-600 text-white mt-4"
        onClick={handleClick}
      >
        <h1 className="mx-auto">Connect Wallet</h1>
      </button>
    </div>
  );
}

function Status({
  address,
  balance,
}: {
  address: string | null;
  balance: bigint;
}) {
  if (!address) {
    return (
      <div className="flex items-center" data-testid="wallet-status">
        <div className="border bg-red-600 border-red-600 rounded-full w-1.5 h-1.5 mr-2"></div>
        <div>Disconnected</div>
      </div>
    );
  }

  return (
    <div className="flex items-center w-full" data-testid="wallet-status">
      <div className="border bg-green-500 border-green-500 rounded-full w-1.5 h-1.5 mr-2"></div>
      <div className="text-s md:text-s">
        <span data-testid="wallet-address">{address}</span> <br />
        <b>Balance:</b> <span data-testid="wallet-balance">{balance.toString()}</span> <b>Wei</b>
        <span className="text-gray-500"> ({formatEther(balance)} ETH)</span>
      </div>
    </div>
  );
}
