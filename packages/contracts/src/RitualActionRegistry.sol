// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract RitualActionRegistry {
    enum Status { Prepared, Approved, Executed, Failed, Cancelled }

    struct ActionRecord {
        address user;
        bytes32 actionId;
        string actionType;
        Status status;
        string metadataUri;
        uint256 createdAt;
    }

    mapping(address => ActionRecord[]) private actionsByUser;

    event ActionPrepared(address indexed user, bytes32 indexed actionId, string actionType, string metadataUri);
    event ActionApproved(address indexed user, bytes32 indexed actionId);
    event ActionExecuted(address indexed user, bytes32 indexed actionId, bytes32 txHash);
    event ActionFailed(address indexed user, bytes32 indexed actionId, string reason);

    function recordAction(bytes32 actionId, string calldata actionType, string calldata metadataUri) external {
        actionsByUser[msg.sender].push(ActionRecord(msg.sender, actionId, actionType, Status.Prepared, metadataUri, block.timestamp));
        emit ActionPrepared(msg.sender, actionId, actionType, metadataUri);
    }

    function updateActionStatus(bytes32 actionId, Status status, string calldata failureReason) external {
        ActionRecord[] storage records = actionsByUser[msg.sender];
        for (uint256 i = 0; i < records.length; i++) {
            if (records[i].actionId == actionId) {
                records[i].status = status;
                if (status == Status.Approved) emit ActionApproved(msg.sender, actionId);
                if (status == Status.Executed) emit ActionExecuted(msg.sender, actionId, bytes32(0));
                if (status == Status.Failed) emit ActionFailed(msg.sender, actionId, failureReason);
                return;
            }
        }
        revert("ACTION_NOT_FOUND");
    }

    function getActionsByUser(address user) external view returns (ActionRecord[] memory) {
        return actionsByUser[user];
    }
}
