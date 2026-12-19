function chooseCoins(coins, amount) {
  const fewest = [0];
  const last = [];

  for (let sum = 1; sum <= amount; sum += 1) {
    fewest[sum] = Infinity;
    for (const coin of coins) {
      if (coin <= sum && fewest[sum - coin] + 1 < fewest[sum]) {
        fewest[sum] = fewest[sum - coin] + 1;
        last[sum] = coin;
      }
    }
  }
  if (fewest[amount] === Infinity) return null;

  const chosen = [];
  for (let rest = amount; rest > 0; rest -= last[rest]) chosen.push(last[rest]);
  return chosen;
}

console.log(chooseCoins([1, 3, 4], 10).join(" + ")); // 3 + 3 + 4
console.log(chooseCoins([5], 3)); // null
