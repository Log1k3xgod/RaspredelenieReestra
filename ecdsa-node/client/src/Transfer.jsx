import { useState } from "react";
import server from "./server";
import { keccak256 } from "ethereum-cryptography/keccak";
import * as secp from "ethereum-cryptography/secp256k1";
import { hexToBytes } from "ethereum-cryptography/utils";

function Transfer({ address, setBalance, privateKey }) {
  const [sendAmount, setSendAmount] = useState("");
  const [recipient, setRecipient] = useState("");

  const setValue = (setter) => (evt) => setter(evt.target.value);

  async function transfer(evt) {
    evt.preventDefault();

    try {
      const amount = parseInt(sendAmount);
      if (!address || !privateKey) {
        throw new Error("Enter a valid private key in Your Wallet");
      }
      if (!Number.isInteger(amount) || amount <= 0) {
        throw new Error("Send Amount must be a positive integer");
      }
      if (!recipient) {
        throw new Error("Recipient is required");
      }

      const transaction = {
        sender: address,
        amount,
        recipient,
      };
      const transactionBytes = new TextEncoder().encode(
        JSON.stringify(transaction),
      );
      const transactionHash = keccak256(transactionBytes);
      const signature = secp.secp256k1.sign(
        transactionHash,
        hexToBytes(privateKey),
      );

      const {
        data: { balance },
      } = await server.post(`send`, {
        ...transaction,
        hexSign: signature.toCompactHex(),
      });
      setBalance(balance);
    } catch (ex) {
      alert(ex.response?.data?.message || ex.message);
    }
  }

  return (
    <form className="container transfer" onSubmit={transfer}>
      <h1>Send Transaction</h1>

      <label>
        Send Amount
        <input
          placeholder="1, 2, 3..."
          value={sendAmount}
          onChange={setValue(setSendAmount)}
        ></input>
      </label>

      <label>
        Recipient
        <input
          placeholder="Type an address, for example: 0x2"
          value={recipient}
          onChange={setValue(setRecipient)}
        ></input>
      </label>

      <input type="submit" className="button" value="Transfer" />
    </form>
  );
}

export default Transfer;
