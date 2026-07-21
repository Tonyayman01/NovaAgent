import { network } from "hardhat";

const connection = await network.connect();
const { ethers } = connection;

if (connection.networkName === "ritual" && !process.env.DEPLOYER_PRIVATE_KEY) {
  throw new Error("Missing DEPLOYER_PRIVATE_KEY in packages/contracts/.env");
}

const registryFactory = await ethers.getContractFactory("RitualActionRegistry");
const registry = await registryFactory.deploy();

await registry.waitForDeployment();

const registryAddress = await registry.getAddress();
const deployment = await registry.deploymentTransaction();

console.log("RitualActionRegistry deployed");
console.log(`Address: ${registryAddress}`);
console.log(`Network: ${connection.networkName}`);
if (deployment) {
  console.log(`Tx hash: ${deployment.hash}`);
}
