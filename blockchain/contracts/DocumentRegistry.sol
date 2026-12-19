// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Stores document digests and their registration metadata.
/// @dev Never store document contents or personal data on a public chain.
contract DocumentRegistry {
    struct Record {
        address owner;
        uint64 registeredAt;
        bool exists;
    }

    mapping(bytes32 => Record) private records;

    event DocumentRegistered(bytes32 indexed digest, address indexed owner, uint256 timestamp);

    error AlreadyRegistered();
    error EmptyDigest();

    function registerDocument(bytes32 digest) external {
        if (digest == bytes32(0)) revert EmptyDigest();
        if (records[digest].exists) revert AlreadyRegistered();

        records[digest] = Record({
            owner: msg.sender,
            registeredAt: uint64(block.timestamp),
            exists: true
        });

        emit DocumentRegistered(digest, msg.sender, block.timestamp);
    }

    function verifyDocument(bytes32 digest)
        external
        view
        returns (bool exists, address owner, uint256 registeredAt)
    {
        Record memory record = records[digest];
        return (record.exists, record.owner, record.registeredAt);
    }
}
