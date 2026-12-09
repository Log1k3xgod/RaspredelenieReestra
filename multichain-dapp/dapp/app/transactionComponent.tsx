"use client";
import { useState } from "react";
import { Address, isAddress, parseGwei } from "viem";
import { ConnectPublicClient, RequestAccount } from "./client";

export default function TransactionComponent() {
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [result, setResult] = useState("");
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);

  const setValue = (setter: (v: string) => void) =>
    (evt: React.ChangeEvent<HTMLInputElement>) => setter(evt.target.value);

  async function handleClick() {
    try {
      if (!isAddress(recipient)) throw new Error("Recipient is not a valid address");
      setBusy(true);
      setIsError(false);
      setResult("Waiting for signature...");

      const { walletClient, address } = await RequestAccount();
      const hash = await walletClient.sendTransaction({
        account: address,
        to: recipient as Address,
        value: parseGwei(amount), // GWei
      });
      setResult(`Transaction sent. Hash: ${hash}. Waiting for confirmation...`);

      const receipt = await ConnectPublicClient().waitForTransactionReceipt({ hash });
      setResult(
        `Transaction successful. Transaction Hash: ${hash}\n` +
          `Status: ${receipt.status}, block ${receipt.blockNumber}`,
      );
    } catch (error) {
      setIsError(true);
      setResult(`Transaction failed: ${error}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card" data-testid="transaction-card">
      <label>
        Amount:
        <input placeholder="GWei" value={amount} onChange={setValue(setAmount)}></input>
      </label>
      <br />
      <label>
        Recipient:
        <input placeholder="Address" value={recipient} onChange={setValue(setRecipient)}></input>
      </label>
      <button
        className="px-8 py-2 rounded-md flex flex-row items-center justify-center bg-indigo-600 text-white disabled:opacity-50"
        disabled={busy}
        onClick={handleClick}
      >
        Send Transaction
      </button>
      {result && (
        <p className={isError ? "result error" : "result"} data-testid="transaction-result">
          {result}
        </p>
      )}
    </div>
  );
}
