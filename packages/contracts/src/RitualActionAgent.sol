// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract RitualActionAgent {
    struct Proposal {
        address user;
        string command;
        string structuredJson;
        bool valid;
        bool cancelled;
    }

    mapping(bytes32 => Proposal) public proposals;

    event IntentSubmitted(address indexed user, bytes32 indexed proposalId, string command);
    event IntentParsed(bytes32 indexed proposalId, string structuredJson);
    event ClarificationRequired(bytes32 indexed proposalId, string question);
    event ActionPrepared(address indexed user, bytes32 indexed proposalId);

    function submitIntent(string calldata command) external returns (bytes32 proposalId) {
        proposalId = keccak256(abi.encode(msg.sender, command, block.timestamp, block.number));
        proposals[proposalId] = Proposal(msg.sender, command, "", false, false);
        emit IntentSubmitted(msg.sender, proposalId, command);
    }

    function requestIntentParsing(bytes32 proposalId) external view {
        require(proposals[proposalId].user == msg.sender, "NOT_OWNER");
    }

    function receiveIntentResult(bytes32 proposalId, string calldata structuredJson, bool valid) external {
        Proposal storage proposal = proposals[proposalId];
        require(proposal.user != address(0), "UNKNOWN_PROPOSAL");
        proposal.structuredJson = structuredJson;
        proposal.valid = valid;
        emit IntentParsed(proposalId, structuredJson);
        if (valid) emit ActionPrepared(proposal.user, proposalId);
    }

    function validateProposedAction(bytes32 proposalId) external view returns (bool) {
        Proposal storage proposal = proposals[proposalId];
        return proposal.user != address(0) && proposal.valid && !proposal.cancelled;
    }

    function requestExternalData(bytes32 proposalId) external view {
        require(proposals[proposalId].user == msg.sender, "NOT_OWNER");
    }

    function storeProposal(bytes32 proposalId, string calldata structuredJson) external {
        require(proposals[proposalId].user == msg.sender, "NOT_OWNER");
        proposals[proposalId].structuredJson = structuredJson;
    }

    function cancelProposal(bytes32 proposalId) external {
        require(proposals[proposalId].user == msg.sender, "NOT_OWNER");
        proposals[proposalId].cancelled = true;
    }
}
