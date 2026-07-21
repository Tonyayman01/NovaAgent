// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ScheduledActionManager {
    struct Schedule {
        address user;
        string asset;
        string operator;
        uint256 value;
        uint256 intervalMinutes;
        bool active;
        bool readyForApproval;
    }

    mapping(bytes32 => Schedule) public schedules;

    event ScheduleCreated(address indexed user, bytes32 indexed scheduleId, string asset, uint256 intervalMinutes);
    event ConditionMet(address indexed user, bytes32 indexed scheduleId);

    function createSchedule(string calldata asset, string calldata operator, uint256 value, uint256 intervalMinutes) external returns (bytes32 scheduleId) {
        require(intervalMinutes >= 16, "INTERVAL_TOO_SHORT");
        scheduleId = keccak256(abi.encode(msg.sender, asset, operator, value, block.timestamp));
        schedules[scheduleId] = Schedule(msg.sender, asset, operator, value, intervalMinutes, true, false);
        emit ScheduleCreated(msg.sender, scheduleId, asset, intervalMinutes);
    }

    function cancelSchedule(bytes32 scheduleId) external {
        require(schedules[scheduleId].user == msg.sender, "NOT_OWNER");
        schedules[scheduleId].active = false;
    }

    function evaluateCondition(bytes32 scheduleId, uint256 observedPrice) external returns (bool met) {
        Schedule storage schedule = schedules[scheduleId];
        require(schedule.active, "INACTIVE");
        bytes32 op = keccak256(bytes(schedule.operator));
        met = (op == keccak256("below") && observedPrice < schedule.value) || (op == keccak256("above") && observedPrice > schedule.value);
        if (met) {
            schedule.readyForApproval = true;
            emit ConditionMet(schedule.user, scheduleId);
        }
    }

    function markReadyForApproval(bytes32 scheduleId) external {
        require(schedules[scheduleId].user == msg.sender, "NOT_OWNER");
        schedules[scheduleId].readyForApproval = true;
    }
}
