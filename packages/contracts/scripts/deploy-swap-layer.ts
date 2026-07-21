import { parseUnits } from "ethers";
import { network } from "hardhat";

const connection = await network.connect();
const { ethers } = connection;

if (connection.networkName === "ritual" && !process.env.DEPLOYER_PRIVATE_KEY) {
  throw new Error("Missing DEPLOYER_PRIVATE_KEY in packages/contracts/.env");
}

const [deployer] = await ethers.getSigners();

const tokenFactory = await ethers.getContractFactory("TestToken");
const routerFactory = await ethers.getContractFactory("NovaSwapRouter");

const rit = await tokenFactory.deploy("Nova Test RIT", "RIT", 18);
const usdc = await tokenFactory.deploy("Nova Test USDC", "USDC", 6);
const router = await routerFactory.deploy();

await rit.waitForDeployment();
await usdc.waitForDeployment();
await router.waitForDeployment();

const ritAddress = await rit.getAddress();
const usdcAddress = await usdc.getAddress();
const routerAddress = await router.getAddress();

const userRit = parseUnits("1000", 18);
const userUsdc = parseUnits("1000", 6);
const liquidityRit = parseUnits("10000", 18);
const liquidityUsdc = parseUnits("4200", 6);

await (await rit.mint(deployer.address, userRit + liquidityRit)).wait();
await (await usdc.mint(deployer.address, userUsdc + liquidityUsdc)).wait();
await (await rit.approve(routerAddress, liquidityRit)).wait();
await (await usdc.approve(routerAddress, liquidityUsdc)).wait();
await (await router.addLiquidity(ritAddress, usdcAddress, liquidityRit, liquidityUsdc)).wait();

console.log("Nova swap layer deployed");
console.log(`Network: ${connection.networkName}`);
console.log(`RIT: ${ritAddress}`);
console.log(`USDC: ${usdcAddress}`);
console.log(`Router: ${routerAddress}`);
console.log(`Deployer/user: ${deployer.address}`);
