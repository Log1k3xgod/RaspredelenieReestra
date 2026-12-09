# Практическое задание 7: Multichain dApps

Распределённое приложение на [Next.js](https://nextjs.org/) и [viem](https://viem.sh/) для тестовой сети Ethereum **Sepolia**.

Что умеет приложение:

- подключает web3-кошелёк (MetaMask) и показывает адрес и баланс;
- отправляет перевод ETH, сумма задаётся в GWei;
- читает данные NFT-контракта ERC-721 `0xae2a37b60b7af7fcca8167df617f82a34f22719c`: `symbol()`, `name()`, `ownerOf(tokenId)`;
- **самостоятельное задание**: работает с контрактом Wrapped Ether (WETH9) `0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14`. Читает данные токена ERC-20 (name, symbol, decimals, totalSupply, balanceOf) и вызывает `deposit` и `withdraw`, то есть меняет ETH на WETH и обратно.

## Структура

```
multichain-dapp/
├── dapp/                          приложение
│   ├── app/
│   │   ├── client.ts              публичный клиент и клиент кошелька viem
│   │   ├── walletComponent.tsx    подключение кошелька и баланс
│   │   ├── transactionComponent.tsx  перевод в GWei
│   │   ├── tokenComponent.tsx     чтение контракта ERC-721
│   │   ├── abi.ts                 ABI контракта ERC-721
│   │   ├── wethComponent.tsx      самостоятельное задание: WETH
│   │   ├── wethAbi.ts             ABI контракта WETH
│   │   ├── page.tsx               главная страница
│   │   ├── layout.tsx, globals.css
│   ├── e2e/                       e2e-тесты Playwright
│   │   ├── wallet.ts              тестовый провайдер window.ethereum
│   │   └── dapp.spec.ts           сами тесты
│   ├── .env.test.example          шаблон настроек для тестов
│   └── package.json, конфиги
└── report/                        отчёт
```

## Что нужно установить

- [Node.js](https://nodejs.org/) версии 20.9 или новее (проверить: `node -v`);
- для ручной проверки в браузере — расширение [MetaMask](https://metamask.io/) с включённой тестовой сетью Sepolia.

## Запуск приложения

Все команды выполняются в папке `dapp`:

```bash
cd dapp
npm ci          # установить зависимости строго по package-lock.json
npm run dev     # запустить в режиме разработки
```

Откройте http://localhost:3000. В MetaMask выберите сеть Sepolia, нажмите **Connect Wallet** и подтвердите подключение. Если кошелёк стоит в другой сети, приложение само попросит переключиться на Sepolia.

Без MetaMask страница откроется, но кнопки покажут ошибку «Web3 wallet is not installed».

Тестовый ETH для Sepolia раздают бесплатно, например [кран Google Cloud](https://cloud.google.com/application/web3/faucet/ethereum/sepolia) или [PoW-кран](https://sepolia-faucet.pk910.de). Настоящих денег он не стоит.

Что проверить вручную:

1. **Connect Wallet** — должны появиться адрес и баланс в Wei.
2. **Send Transaction** — введите сумму в GWei (например, `1000`) и адрес получателя, подтвердите в MetaMask. После подтверждения в сети появятся хеш, статус `success` и номер блока.
3. **Token Info** (карточка ERC-721) — адрес `0xae2a37b60b7af7fcca8167df617f82a34f22719c`, Token Id `1`. Ожидаемый ответ: `Symbol: RUD`, `Name: RubberDuckERC721` и адрес владельца.
4. Карточка **WETH**: адрес подставлен заранее. **Token Info** показывает данные токена и ваш баланс WETH, **Wrap ETH** и **Unwrap WETH** меняют ETH на WETH и обратно на сумму из поля Amount (в GWei).

## Проверка кода и сборка

```bash
npm run lint    # ESLint, при отсутствии ошибок ничего не выводит
npm run build   # production-сборка
npm start       # запуск собранной версии на http://localhost:3000
```

## Автотесты (Playwright)

Тесты открывают приложение в браузере Chromium и работают с **настоящей сетью Sepolia**. Расширение MetaMask в автотест не встроить, поэтому вместо него в страницу подставляется тестовый провайдер `window.ethereum` (файл `e2e/wallet.ts`). Транзакции он подписывает ключом тестового кошелька из настроек, остальные запросы отправляет в Sepolia через публичный RPC.

1. Создайте отдельный тестовый кошелёк (например, новый аккаунт в MetaMask) и получите на него 0.01–0.05 Sepolia ETH из крана. Одного прогона хватает с запасом: он тратит меньше 0.0001 ETH.
2. Скопируйте `.env.test.example` в `.env.test.local` и впишите туда закрытый ключ этого кошелька и любой адрес получателя. Файл `.env.test.local` в git не попадает.
3. Запустите:

   ```bash
   npx playwright install chromium   # один раз: скачать браузер
   npm run build                     # тесты запускают собранную версию
   npx playwright test               # 7 тестов, около минуты
   npx playwright show-report        # HTML-отчёт по последнему прогону
   ```

Что проверяют тесты:

| Тест | Проверка |
|---|---|
| кошелёк: до подключения | статус Disconnected |
| кошелёк: подключение | адрес и баланс совпадают с данными из блокчейна |
| транзакция: перевод 1000 GWei | транзакция подтверждена, баланс получателя вырос ровно на 1000 GWei |
| транзакция: неверный адрес | перевод на некорректный адрес отклоняется до отправки |
| ERC-721 | symbol `RUD`, name `RubberDuckERC721`, владелец токена с id = 1 |
| WETH: чтение | name, symbol, decimals и адрес кошелька |
| WETH: deposit и withdraw | после wrap 2000 GWei и unwrap 500 GWei баланс WETH вырос на 1500 GWei |

В выводе тестов есть ссылка `tx: https://sepolia.etherscan.io/tx/...` — по ней видно перевод в обозревателе блоков.

Порт 8102, на котором тесты запускают приложение, задаётся в `playwright.config.ts`.
