# NovaAgent

Ask. Review. Act onchain.

NovaAgent is an independent Chrome extension and companion website for preparing onchain actions from natural language. Ritual is the underlying ecosystem and target infrastructure, not the product name.

## Why Ritual

The product is designed around Ritual Chain rather than simple branding:

- Chain ID: `1979`
- RPC: `https://rpc.ritualfoundation.org`
- Native currency: `RITUAL`
- Scheduler heartbeat assumption: every 16 minutes in demo, under the ~16.6 minute liveness cap
- Demo cost note: slow floor is roughly `87 beats/day * 0.0012 RITUAL = ~0.10 RITUAL/day`; a 5 minute cadence is roughly `~0.26 RITUAL/day`

## What Is Actually Powered By Ritual?

Right now, the extension is in `DEMO_MODE=true`.

- Ritual LLM: adapter interface exists; live precompile wiring is Phase 4.
- Ritual HTTP: quote/price UI is deterministic demo data; live approved-domain HTTP precompile is Phase 4.
- Ritual Scheduler: schedule UX and contract stub exist; live recurring execution is Phase 5.
- Ritual Secrets: architecture note only; no plaintext secrets are stored.
- RitualWallet: not yet used; planned only for Ritual precompile execution fees, separated from user wallet funds.
- User wallet: final approval is always required before execution.
- NovaSwapRouter: live Ritual testnet test-token router for the RIT/USDC pair.

No real mainnet swaps are executed by this MVP.

## Architecture

```mermaid
flowchart LR
  User["User in Chrome popup"] --> Extension["React MV3 Extension"]
  Extension --> Shared["Shared Zod schema and safety rules"]
  Extension --> Wallet["Injected EVM wallet"]
  Extension --> Registry["RitualActionRegistry.sol"]
  Extension --> Agent["RitualActionAgent.sol"]
  Agent --> LLM["Ritual LLM precompile, Phase 4"]
  Agent --> HTTP["Ritual HTTP precompile, Phase 4"]
  Agent --> Scheduler["Ritual Scheduler, Phase 5"]
```

## Local Setup

```bash
npm install
npm run dev
npm run dev:api
npm run build
npm run lint
npm run test
```

OpenRouter development parser:

```bash
cd apps/web
AI_PROVIDER=openrouter OPENROUTER_API_KEY=your_key npm run dev
```

Extension connected to that parser:

```bash
VITE_PARSE_INTENT_URL=http://127.0.0.1:3000/api/parse-intent npm run dev -w apps/extension -- --host 127.0.0.1
```

If `VITE_PARSE_INTENT_URL` is not set or the backend is unavailable, the extension falls back to deterministic local parsing and labels the flow as demo/local.

To load in Chrome:

1. Run `npm run build`.
2. Open `chrome://extensions`.
3. Enable Developer Mode.
4. Load unpacked folder: `apps/extension/dist`.

Deploy the onchain registry to Ritual testnet with Hardhat:

```bash
cd packages/contracts
cp .env.example .env
# Put DEPLOYER_PRIVATE_KEY in .env locally. Never commit it.
npm run deploy:registry
```

After deployment, set `VITE_RITUAL_REGISTRY_ADDRESS` to the deployed `RitualActionRegistry` address and restart the extension dev server/build.

## Environment

Do not expose server API keys in extension code.

```bash
DEMO_MODE=true
AI_PROVIDER=ritual
RITUAL_RPC_URL=https://rpc.ritualfoundation.org
OPENROUTER_API_KEY=server-side-only
VITE_PARSE_INTENT_URL=http://127.0.0.1:3000/api/parse-intent
VITE_RITUAL_REGISTRY_ADDRESS=0x...
VITE_NOVA_SWAP_ROUTER_ADDRESS=0xd60AF387d2834029419ADb75C826309Ea4153a8A
```

## Parser Flows

Development flow:

```text
User message
  -> OpenRouter backend parses the intent
  -> extension validates the result with Zod
  -> SwapProvider retrieves quote
  -> extension displays preview
  -> wallet signs
```

Target Ritual flow:

```text
User message
  -> Ritual LLM parses the intent
  -> Ritual HTTP gets approved external data
  -> deterministic validation
  -> extension displays preview
  -> user wallet signs
```

## Safety Model

The LLM is only an intent parser and explanation engine. Deterministic code owns validation:

- supported action allowlist
- token allowlist
- Ritual testnet allowlist
- recipient address validation
- preview spend limit
- slippage cap
- human approval requirement
- execution button locked unless validation passes

## Demo Script

1. Connect wallet.
2. Click `Swap`.
3. Tell NovaAgent the token, amount, and destination token when asked.
4. Review quote, route, gas, and warning.
5. Click `Approve`.
6. Click `Execute`.
7. Open History and show the saved confirmed action.
8. Open Scheduled Actions and explain the 16 minute heartbeat / ~0.10 RITUAL per day floor.

## Phase Plan

- Phase 1: extension UI, wallet connection, fake chat responses, action state machine.
- Phase 2: OpenRouter development parser through `apps/web` API route, Zod validation, clarification flow.
- Phase 3: Solidity registry deployment on Ritual testnet, onchain history.
- Phase 4: Ritual LLM adapter, Ritual HTTP integration, callback authorization.
- Phase 5: Scheduler, encrypted secrets architecture, expanded tests, final README screenshots.
