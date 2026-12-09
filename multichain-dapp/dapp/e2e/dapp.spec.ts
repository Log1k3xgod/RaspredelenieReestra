import { parseGwei, getAddress } from "viem";
import { test, expect, account, publicClient } from "./wallet";

const SHOTS = "test-results/screens";
const NFT = "0xae2a37b60b7af7fcca8167df617f82a34f22719c";
const NFT_OWNER_1 = "0x318b96BC87893C5aF0E639af86da13b83B519253";
const RECIPIENT = getAddress(process.env.TEST_RECIPIENT!);

test.describe.configure({ mode: "serial" });

test("кошелёк: до подключения статус Disconnected", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("wallet-status")).toHaveText("Disconnected");
  await page.screenshot({ path: `${SHOTS}/app-start.png`, fullPage: true });
});

test("кошелёк: подключение показывает адрес и баланс из Sepolia", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Connect Wallet" }).click();

  await expect(page.getByTestId("wallet-address")).toHaveText(account.address);
  const balance = await publicClient.getBalance({ address: account.address });
  await expect(page.getByTestId("wallet-balance")).toHaveText(balance.toString());
  await page.getByTestId("wallet-card").screenshot({ path: `${SHOTS}/app-wallet.png` });
});

test("транзакция: перевод 1000 GWei подтверждается в сети", async ({ page }) => {
  const before = await publicClient.getBalance({ address: RECIPIENT });

  await page.goto("/");
  const card = page.getByTestId("transaction-card");
  await card.getByPlaceholder("GWei").fill("1000");
  await card.getByPlaceholder("Address").fill(RECIPIENT);
  await card.getByRole("button", { name: "Send Transaction" }).click();

  const result = page.getByTestId("transaction-result");
  await expect(result).toContainText("Transaction successful");
  await expect(result).toContainText("Status: success");
  await card.screenshot({ path: `${SHOTS}/app-transaction.png` });

  const hash = (await result.innerText()).match(/0x[0-9a-f]{64}/)![0] as `0x${string}`;
  const tx = await publicClient.getTransaction({ hash });
  expect(getAddress(tx.from)).toBe(account.address);
  expect(getAddress(tx.to!)).toBe(RECIPIENT);
  expect(tx.value).toBe(parseGwei("1000"));
  expect(await publicClient.getBalance({ address: RECIPIENT })).toBe(before + parseGwei("1000"));
  console.log(`tx: https://sepolia.etherscan.io/tx/${hash}`);
});

test("транзакция: неверный адрес получателя отклоняется", async ({ page }) => {
  await page.goto("/");
  const card = page.getByTestId("transaction-card");
  await card.getByPlaceholder("GWei").fill("1");
  await card.getByPlaceholder("Address").fill("0x123");
  await card.getByRole("button", { name: "Send Transaction" }).click();
  await expect(page.getByTestId("transaction-result")).toContainText("Recipient is not a valid address");
});

test("ERC-721: symbol, name и владелец токена", async ({ page }) => {
  await page.goto("/");
  const card = page.getByTestId("token-card");
  await card.getByPlaceholder("Smart Contract Instance").fill(NFT);
  await card.getByPlaceholder("1").fill("1");
  await card.getByRole("button", { name: "Token Info" }).click();

  const result = page.getByTestId("token-result");
  await expect(result).toContainText("Symbol: RUD");
  await expect(result).toContainText("Name: RubberDuckERC721");
  await expect(result).toContainText(`Owner of token_id = 1: ${NFT_OWNER_1}`);
  await card.screenshot({ path: `${SHOTS}/app-token.png` });
});

test("WETH: чтение данных токена", async ({ page }) => {
  await page.goto("/");
  const card = page.getByTestId("weth-card");
  await card.getByRole("button", { name: "Token Info" }).click();

  const info = page.getByTestId("weth-info");
  await expect(info).toContainText("Wrapped Ether");
  await expect(info).toContainText("WETH");
  await expect(info).toContainText("18");
  await expect(info).toContainText(account.address);
});

test("WETH: deposit и withdraw меняют баланс", async ({ page }) => {
  await page.goto("/");
  const card = page.getByTestId("weth-card");
  const balance = page.getByTestId("weth-balance");
  const status = page.getByTestId("weth-status");

  await card.getByRole("button", { name: "Token Info" }).click();
  const start = BigInt((await balance.getAttribute("data-wei"))!);

  await card.getByPlaceholder("GWei").fill("2000");
  await card.getByRole("button", { name: "Wrap ETH" }).click();
  await expect(status).toContainText("Wrapped 2000 GWei", { timeout: 150_000 });
  await expect(balance).toHaveAttribute("data-wei", (start + parseGwei("2000")).toString());
  await card.screenshot({ path: `${SHOTS}/app-weth-wrap.png` });

  await card.getByPlaceholder("GWei").fill("500");
  await card.getByRole("button", { name: "Unwrap WETH" }).click();
  await expect(status).toContainText("Unwrapped 500 GWei", { timeout: 150_000 });
  await expect(balance).toHaveAttribute("data-wei", (start + parseGwei("1500")).toString());
  await card.screenshot({ path: `${SHOTS}/app-weth-unwrap.png` });
});
