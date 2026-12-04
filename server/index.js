const express = require("express");
const app = express();
const cors = require("cors");
const port = 3042;
const {
  keccak256,
} = require("ethereum-cryptography/keccak");
const {
  secp256k1,
} = require("ethereum-cryptography/secp256k1");

app.use(cors());
app.use(express.json());

const balances = {
  "03e3322cabc5e657ed862da873d81f2c17852b6560b932d243840c877e79a75dd1": 100,
  "03b4419ffacec3a918eca553067f351910e41d4b896283bc6490813b29b9a561e8": 50,
  "03da562415ac417d35b432e610aca663d913b523cc9f648bc3b918e3fc075b1cdd": 75,
};

app.get("/balance/:address", (req, res) => {
  const { address } = req.params;
  const balance = balances[address] || 0;
  res.send({ balance });
});

app.post("/send", (req, res) => {
  const { sender, recipient, amount, hexSign } = req.body;

  if (
    typeof sender !== "string" ||
    typeof recipient !== "string" ||
    !Number.isInteger(amount) ||
    amount <= 0 ||
    typeof hexSign !== "string"
  ) {
    return res.status(400).send({ message: "Invalid transaction!" });
  }

  const transaction = { sender, amount, recipient };
  const transactionBytes = new TextEncoder().encode(
    JSON.stringify(transaction),
  );
  const transactionHash = keccak256(transactionBytes);
  let isSigned = false;

  try {
    isSigned = secp256k1.verify(hexSign, transactionHash, sender);
  } catch {
    isSigned = false;
  }

  if (!isSigned) {
    return res.status(400).send({ message: "Not signed!" });
  }

  setInitialBalance(sender);
  setInitialBalance(recipient);

  if (balances[sender] < amount) {
    return res.status(400).send({ message: "Not enough funds!" });
  } else {
    balances[sender] -= amount;
    balances[recipient] += amount;
    return res.send({ balance: balances[sender] });
  }
});

app.listen(port, () => {
  console.log(`Listening on port ${port}!`);
});

function setInitialBalance(address) {
  if (!balances[address]) {
    balances[address] = 0;
  }
}
