// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script} from "forge-std/Script.sol";
import {RitualActionRegistry} from "../src/RitualActionRegistry.sol";

contract DeployRegistry is Script {
    function run() external returns (RitualActionRegistry registry) {
        vm.startBroadcast();
        registry = new RitualActionRegistry();
        vm.stopBroadcast();
    }
}
