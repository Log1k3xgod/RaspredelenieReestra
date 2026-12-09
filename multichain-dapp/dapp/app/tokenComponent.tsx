"use client";
import { getContract, Address, isAddress } from "viem";
import { contractAbi } from "./abi";
import { ConnectWalletClient } from "./client";
import { useState } from "react";

export default function TokenComponent() {
  const [contractAddress, setContractAddress] = useState("");
  const [tokenId, setTokenId] = useState("");
  const [result, setResult] = useState("");
  const [isError, setIsError] = useState(false);

  const setValue = (setter: (v: string) => void) =>
    (evt: React.ChangeEvent<HTMLInputElement>) => setter(evt.target.value);

  async function buttonClick() {
    try {
      if (!isAddress(contractAddress)) throw new Error("Contract address is not valid");
      // Клиент создаётся в обработчике: при серверном рендере window ещё нет
      const walletClient = ConnectWalletClient();
      const checkedAddress = contractAddress as Address;
      const contract = getContract({
        address: checkedAddress,
        abi: contractAbi,
        client: walletClient,
      });
      console.log("Connected to Contract: ", contract);

      const symbol = await contract.read.symbol();
      const name = await contract.read.name();
      console.log(`Symbol: ${symbol}\nName: ${name}\n`);

      const token_id = BigInt(tokenId || "1");
      const owner = await contract.read.ownerOf([token_id]);
      setIsError(false);
      setResult(`Symbol: ${symbol}\nName: ${name}\nOwner of token_id = ${token_id}: ${owner}`);
    } catch (error) {
      setIsError(true);
      setResult(`Request failed: ${error}`);
    }
  }

  return (
    <div className="card" data-testid="token-card">
      <label>
        Address:
        <input
          placeholder="Smart Contract Instance"
          value={contractAddress}
          onChange={setValue(setContractAddress)}
        ></input>
      </label>
      <br />
      <label>
        Token Id:
        <input placeholder="1" value={tokenId} onChange={setValue(setTokenId)}></input>
      </label>
      <button
        className="px-8 py-2 rounded-md flex flex-row items-center justify-center bg-indigo-600 text-white"
        onClick={buttonClick}
      >
        <h1 className="text-center">Token Info</h1>
      </button>
      {result && (
        <p className={isError ? "result error" : "result"} data-testid="token-result">
          {result}
        </p>
      )}
    </div>
  );
}
