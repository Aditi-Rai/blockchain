const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("VulnerableLottery - Timestamp Manipulation Test", function () {
  let lottery;
  let owner, player1, player2, player3;

  beforeEach(async function () {
    [owner, player1, player2, player3] = await ethers.getSigners();
    
    const VulnerableLottery = await ethers.getContractFactory("VulnerableLottery");
    lottery = await VulnerableLottery.deploy();
    await lottery.waitForDeployment();
  });

  it("Should demonstrate timestamp manipulation vulnerability", async function () {
    console.log("\n🎰 DEMONSTRATING TIMESTAMP VULNERABILITY\n");
    
    // Players enter the lottery
    await lottery.connect(player1).enter({ value: ethers.parseEther("1") });
    await lottery.connect(player2).enter({ value: ethers.parseEther("1") });
    await lottery.connect(player3).enter({ value: ethers.parseEther("1") });

    console.log("✅ 3 players entered the lottery:");
    console.log(`   Player 1: ${player1.address}`);
    console.log(`   Player 2: ${player2.address}`);
    console.log(`   Player 3: ${player3.address}`);

    // Get current timestamp after all players entered
    const currentTime = await time.latest();
    console.log(`\n⏰ Current block timestamp: ${currentTime}`);

    // Calculate which player would win at next block
    let nextBlockTime = currentTime + 1;
    let currentWinner = nextBlockTime % 3;
    console.log(`   Winner at next block would be: Player ${currentWinner + 1}`);

    // Manipulate timestamp to make a different player win
    console.log("\n🔧 ATTACK: Manipulating timestamp to change the winner...");
    
    // Find a timestamp that gives a different winner
    let targetTime = nextBlockTime + 1;
    while ((targetTime % 3) === currentWinner) {
      targetTime++;
    }
    
    const targetWinner = targetTime % 3;
    const timeIncrease = targetTime - currentTime;
    console.log(`   Increasing time by ${timeIncrease} seconds to timestamp: ${targetTime}`);
    console.log(`   Target winner index: ${targetWinner} (Player ${targetWinner + 1})`);

    // Set the timestamp (simulating miner manipulation)
    await time.increase(timeIncrease);

    // Pick winner
    const tx = await lottery.pickWinner();
    const receipt = await tx.wait();
    
    // Get the winner from event
    const event = receipt.logs.find(log => {
      try {
        return lottery.interface.parseLog(log).name === "WinnerPicked";
      } catch {
        return false;
      }
    });
    
    const parsedEvent = lottery.interface.parseLog(event);
    const winner = parsedEvent.args.winner;
    const index = parsedEvent.args.index;

    console.log(`\n🎉 Winner picked: ${winner}`);
    console.log(`   Winner index: ${index}`);
    console.log(`   Winner is: Player ${Number(index) + 1}`);

    // Verify that we successfully manipulated the outcome to get a different winner
    expect(Number(index)).to.not.equal(currentWinner);
    
    console.log("\n⚠️  VULNERABILITY CONFIRMED:");
    console.log("   The outcome was successfully manipulated by adjusting the timestamp!");
    console.log("   A miner could do this to favor a specific player.\n");
  });

  it("Should show how timestamp can be manipulated within mining window", async function () {
    console.log("\n📊 SHOWING MULTIPLE POSSIBLE OUTCOMES\n");
    
    // Deploy a fresh contract for each test
    const VulnerableLottery = await ethers.getContractFactory("VulnerableLottery");
    
    // Enter 5 players
    const players = [owner, player1, player2, player3, await ethers.provider.getSigner(4)];
    
    const results = [];
    const baseTime = await time.latest();
    
    // Test with different timestamps within +15 seconds (realistic miner manipulation range)
    for (let offset = 1; offset <= 15; offset += 3) {
      const testLottery = await VulnerableLottery.deploy();
      await testLottery.waitForDeployment();
      
      // Players enter
      for (let i = 0; i < 5; i++) {
        await testLottery.connect(players[i]).enter({ value: ethers.parseEther("1") });
      }
      
      const currentTime = await time.latest();
      const manipulatedTime = currentTime + offset;
      const predictedWinner = manipulatedTime % 5;
      
      await time.increase(offset);
      
      const tx = await testLottery.pickWinner();
      const receipt = await tx.wait();
      
      const event = receipt.logs.find(log => {
        try {
          return testLottery.interface.parseLog(log).name === "WinnerPicked";
        } catch {
          return false;
        }
      });
      
      const parsedEvent = testLottery.interface.parseLog(event);
      const index = Number(parsedEvent.args.index);
      
      results.push({ offset, winner: index });
      console.log(`Timestamp offset: +${offset}s → Winner: Player ${index + 1}`);
    }
    
    // Check if different winners are possible
    const uniqueWinners = [...new Set(results.map(r => r.winner))];
    console.log(`\n⚠️  Within 15 seconds, ${uniqueWinners.length} different players could win!`);
    console.log("   This proves the lottery is easily manipulable by miners.\n");
    
    expect(uniqueWinners.length).to.be.greaterThan(1);
  });
});
