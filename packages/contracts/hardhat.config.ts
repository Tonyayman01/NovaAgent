import hardhatEthers from "@nomicfoundation/hardhat-ethers";
import type { HardhatUserConfig } from "hardhat/config";
import "dotenv/config";

const ritualRpcUrl = process.env.RITUAL_RPC_URL ?? "https://rpc.ritualfoundation.org";
const deployerPrivateKey = process.env.DEPLOYER_PRIVATE_KEY;

const config: HardhatUserConfig = {
  plugins: [hardhatEthers],
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  paths: {
    sources: "./src",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts"
  },
  networks: {
    hardhatMainnet: {
      type: "edr-simulated",
      chainType: "l1"
    },
    ritual: {
      type: "http",
      url: ritualRpcUrl,
      chainType: "generic",
      accounts: deployerPrivateKey ? [deployerPrivateKey] : []
    }
  }
};

export default config;
