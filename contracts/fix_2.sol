// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
 
/*
FIX #2: COMMIT–REVEAL RANDOMNESS
--------------------------------
How it works:
1. Players first "commit" to a secret by submitting a hash.
2. Later, they "reveal" the secret.
3. The final randomness = hash of all secrets + block.prevrandao.
 
Why it fixes the issue:
- Miners cannot predict the commitments.
- Timestamp is never used.
- Randomness is decided by user secrets, not block parameters.
*/
contract FixedLotteryCommitReveal {
    struct Player {
        address addr;
        bytes32 commitHash;
        uint secret;
        bool revealed;
    }
 
    Player[] public players;
 
    // Step 1: Commit secret hash
    function commit(bytes32 commitHash) external payable {
        require(msg.value == 1 ether, "Send 1 ETH");
        players.push(Player(msg.sender, commitHash, 0, false));
    }
 
    // Step 2: Reveal secret
    function reveal(uint secret) external {
        for (uint i = 0; i < players.length; i++) {
            if (players[i].addr == msg.sender) {
                require(
                    players[i].commitHash == keccak256(abi.encodePacked(secret)),
                    "Invalid secret"
                );
                players[i].secret = secret;
                players[i].revealed = true;
                return;
            }
        }
        revert("Not found");
    }
 
    // Step 3: Pick winner (secure randomness)
    function pickWinner() external returns (address) {
        uint combined;
 
        // Everyone must reveal
        for (uint i = 0; i < players.length; i++) {
            require(players[i].revealed, "All players must reveal");
            combined ^= players[i].secret; // XOR all secrets
        }
 
        // secure randomness
        uint random = uint(keccak256(abi.encodePacked(combined, block.prevrandao)));
        uint index = random % players.length;
 
        address winner = players[index].addr;
 
        delete players;
        return winner;
    }
}