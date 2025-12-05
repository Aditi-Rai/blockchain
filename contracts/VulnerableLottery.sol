// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
 
/*
VULNERABILITY: TIMESTAMP DEPENDENCE
----------------------------------
This contract uses block.timestamp to choose the lottery winner.
Miners can manipulate the timestamp by ~±15 seconds.
 
If the miner wants a specific player to win, they can slightly adjust
the timestamp so that:
 
    winnerIndex = block.timestamp % players.length
 
selects the player they prefer.
 
This makes the lottery outcome manipulable and unfair.
*/
contract VulnerableLottery {
    address[] public players;
 
    event WinnerPicked(address winner, uint index);
 
    function enter() external payable {
        require(msg.value == 1 ether, "Send 1 ETH");
        players.push(msg.sender);
    }
 
    // ❌ VULNERABLE: uses block.timestamp for randomness
    function pickWinner() external {
        require(players.length > 0, "No players");
 
        uint index = uint(block.timestamp) % players.length;
        address winner = players[index];
 
        emit WinnerPicked(winner, index);
 
        delete players; // reset
    }
}