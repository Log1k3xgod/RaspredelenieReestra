import server from "./server";
import * as secp from "ethereum-cryptography/secp256k1";
import { hexToBytes, toHex } from "ethereum-cryptography/utils";

function Wallet({
  address,
  setAddress,
  balance,
  setBalance,
  privateKey,
  setPrivateKey,
}) {
  async function onChange(evt) {
    const privateKeyValue = evt.target.value.trim();
    setPrivateKey(privateKeyValue);

    if (!privateKeyValue) {
      setAddress("");
      setBalance(0);
      return;
    }

    try {
      const publicKey = secp.secp256k1.getPublicKey(
        hexToBytes(privateKeyValue),
      );
      const address = toHex(publicKey);
      setAddress(address);

      const {
        data: { balance },
      } = await server.get(`balance/${address}`);
      setBalance(balance);
    } catch {
      setAddress("");
      setBalance(0);
    }
  }

  return (
    <div className="container wallet">
      <h1>Your Wallet</h1>

      <label>
        Private Key
        <input
          placeholder="Type your private key"
          value={privateKey}
          onChange={onChange}
        ></input>
      </label>

      {address && <div className="address">Address: {address}</div>}
      <div className="balance">Balance: {balance}</div>
    </div>
  );
}

export default Wallet;
