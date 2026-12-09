"use client";
import { useState } from "react";
import { Address, formatUnits, getContract, isAddress, parseGwei } from "viem";
import { wethAbi } from "./wethAbi";
import { ConnectPublicClient, RequestAccount } from "./client";

// Wrapped Ether (WETH9) в сети Sepolia: https://sepolia.etherscan.io/address/0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14
export const WETH_SEPOLIA = "0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14";

type TokenInfo = {
  name: string;
  symbol: string;
  decimals: number;
  totalSupply: bigint;
  owner: Address;
  balance: bigint;
};

export default function WethComponent() {
  const [contractAddress, setContractAddress] = useState(WETH_SEPOLIA);
  const [amount, setAmount] = useState("");
  const [info, setInfo] = useState<TokenInfo | null>(null);
  const [status, setStatus] = useState("");
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);

  // Контракт с двумя клиентами: чтение идёт через publicClient,
  // транзакции подписывает кошелёк через walletClient.
  async function connectContract() {
    if (!isAddress(contractAddress)) throw new Error("Contract address is not valid");
    const { walletClient, address } = await RequestAccount();
    const publicClient = ConnectPublicClient();
    const contract = getContract({
      address: contractAddress as Address,
      abi: wethAbi,
      client: { public: publicClient, wallet: walletClient },
    });
    return { contract, publicClient, address };
  }

  // atBlock — блок из квитанции: публичный RPC стоит за балансировщиком, и узел,
  // ещё не получивший этот блок, вернул бы старый баланс. Поэтому читаем на нужном
  // блоке и повторяем запрос, пока узел его не догонит.
  async function loadInfo(atBlock?: bigint) {
    const { contract, address } = await connectContract();
    const at = atBlock ? { blockNumber: atBlock } : {};
    for (let attempt = 1; ; attempt++) {
      try {
        const [name, symbol, decimals, totalSupply, balance] = await Promise.all([
          contract.read.name(),
          contract.read.symbol(),
          contract.read.decimals(),
          contract.read.totalSupply(at),
          contract.read.balanceOf([address], at),
        ]);
        setInfo({ name, symbol, decimals, totalSupply, owner: address, balance });
        return;
      } catch (error) {
        if (!atBlock || attempt >= 10) throw error;
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
  }

  async function run(action: () => Promise<string>) {
    setBusy(true);
    setIsError(false);
    try {
      setStatus(await action());
    } catch (error) {
      setIsError(true);
      setStatus(`Failed: ${error}`);
    } finally {
      setBusy(false);
    }
  }

  const showInfo = () =>
    run(async () => {
      await loadInfo();
      return "Token info loaded";
    });

  // deposit() — payable-функция: отправленный ETH превращается в WETH 1:1
  const wrap = () =>
    run(async () => {
      const { contract, publicClient, address } = await connectContract();
      setStatus("Waiting for signature...");
      const hash = await contract.write.deposit({ account: address, value: parseGwei(amount) });
      setStatus(`Deposit sent: ${hash}. Waiting for confirmation...`);
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      await loadInfo(receipt.blockNumber);
      return `Wrapped ${amount} GWei. Tx ${hash} (${receipt.status}, block ${receipt.blockNumber})`;
    });

  // withdraw(wad) сжигает WETH и возвращает ETH на адрес отправителя
  const unwrap = () =>
    run(async () => {
      const { contract, publicClient, address } = await connectContract();
      setStatus("Waiting for signature...");
      const hash = await contract.write.withdraw([parseGwei(amount)], { account: address });
      setStatus(`Withdraw sent: ${hash}. Waiting for confirmation...`);
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      await loadInfo(receipt.blockNumber);
      return `Unwrapped ${amount} GWei. Tx ${hash} (${receipt.status}, block ${receipt.blockNumber})`;
    });

  const button =
    "px-6 py-2 rounded-md bg-emerald-600 text-white disabled:opacity-50 mr-3";

  return (
    <div className="card" data-testid="weth-card">
      <h2 className="text-lg font-semibold mb-3">WETH (ERC-20) contract</h2>
      <label>
        Address:
        <input
          placeholder="WETH contract"
          value={contractAddress}
          onChange={(e) => setContractAddress(e.target.value)}
        ></input>
      </label>
      <br />
      <label>
        Amount:
        <input placeholder="GWei" value={amount} onChange={(e) => setAmount(e.target.value)}></input>
      </label>
      <div className="flex">
        <button className={button} disabled={busy} onClick={showInfo}>Token Info</button>
        <button className={button} disabled={busy || !amount} onClick={wrap}>Wrap ETH</button>
        <button className={button} disabled={busy || !amount} onClick={unwrap}>Unwrap WETH</button>
      </div>

      {info && (
        <table className="info" data-testid="weth-info">
          <tbody>
            <tr><td>Name</td><td>{info.name}</td></tr>
            <tr><td>Symbol</td><td>{info.symbol}</td></tr>
            <tr><td>Decimals</td><td>{info.decimals}</td></tr>
            <tr><td>Total supply</td><td>{formatUnits(info.totalSupply, info.decimals)} {info.symbol}</td></tr>
            <tr><td>Wallet</td><td>{info.owner}</td></tr>
            <tr>
              <td>Balance</td>
              <td data-testid="weth-balance" data-wei={info.balance.toString()}>
                {formatUnits(info.balance, info.decimals)} {info.symbol}
              </td>
            </tr>
          </tbody>
        </table>
      )}
      {status && (
        <p className={isError ? "result error" : "result"} data-testid="weth-status">{status}</p>
      )}
    </div>
  );
}
