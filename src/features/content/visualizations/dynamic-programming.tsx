"use client";

import { clsx } from "clsx";
import { useI18n } from "@/lib/i18n/client";
import { StepPlayer, type Step } from "./player";

type State = {
  best: number[];
  sum?: number;
  /** The cell that the current coin looks back to. */
  from?: number;
  path?: number[];
  formula?: string;
};

export const code = `function fewestCoins(coins, amount) {
  const best = [0];
  for (let sum = 1; sum <= amount; sum++) {
    best[sum] = Infinity;
    for (const coin of coins) {
      if (coin > sum) continue;
      best[sum] = Math.min(best[sum], best[sum - coin] + 1);
    }
  }
  return best[amount];
}`;

const COINS = [1, 3, 4];
const AMOUNT = 6;

export function coinSteps(coins: number[], amount: number): Step<State>[] {
  const steps: Step<State>[] = [];
  const best = [0];
  const chosen = [0];
  const frame = (line: number, state: Partial<State>, en: string, ka: string) =>
    steps.push({ line, state: { best: [...best], ...state }, description: { en, ka } });

  frame(
    2,
    { sum: 0 },
    "The smallest question comes first: 0 needs no coins.",
    "ჯერ ყველაზე პატარა კითხვაა: 0-ს მონეტა არ სჭირდება.",
  );
  for (let sum = 1; sum <= amount; sum++) {
    best[sum] = Infinity;
    for (const coin of coins) {
      if (coin > sum) continue;
      const rest = sum - coin;
      const candidate = best[rest] + 1;
      const formula = `best[${sum}] = min(${best[sum]}, best[${rest}] + 1) = ${Math.min(best[sum], candidate)}`;
      const better = candidate < best[sum];
      if (better) {
        best[sum] = candidate;
        chosen[sum] = coin;
      }
      frame(
        7,
        { sum, from: rest, formula },
        `Sum ${sum}, last coin ${coin}: ${rest} is left, and the table already knows the answer for it, ${best[rest]}. One more coin makes ${candidate}. ${better ? "That is the best so far." : "That is no better."}`,
        `ჯამი ${sum}, ბოლო მონეტა ${coin}: რჩება ${rest}, რომლის პასუხიც ცხრილმა უკვე იცის: ${best[rest]}. კიდევ ერთი მონეტით გამოდის ${candidate}. ${better ? "ჯერჯერობით ეს საუკეთესოა." : "ეს უკეთესი არ არის."}`,
      );
    }
  }
  const path = [];
  const used = [];
  for (let rest = amount; rest > 0; rest -= chosen[rest]) {
    path.push(rest);
    used.push(chosen[rest]);
  }
  frame(
    10,
    { path: [...path, 0] },
    `Done: ${amount} = ${used.join(" + ")}, so ${best[amount]} coins. Always taking the largest coin first would have given 4 + 1 + 1.`,
    `დასრულდა: ${amount} = ${used.join(" + ")}, ანუ ${best[amount]} მონეტა. ყოველთვის უდიდესი მონეტით დაწყება 4 + 1 + 1-ს მოგვცემდა.`,
  );
  return steps;
}

const steps = coinSteps(COINS, AMOUNT);

const text = {
  en: { title: "Dynamic programming: the fewest coins", coins: "Coins", sum: "Sum", best: "Coins needed" },
  ka: {
    title: "დინამიკური პროგრამირება: ყველაზე ცოტა მონეტა",
    coins: "მონეტები",
    sum: "ჯამი",
    best: "საჭირო მონეტები",
  },
};

export default function DynamicProgrammingVisualization() {
  const { locale } = useI18n();
  const l = text[locale];
  return (
    <StepPlayer
      title={{ en: text.en.title, ka: text.ka.title }}
      steps={steps}
      code={code}
      render={(state) => (
        <div>
          <p className="text-xs text-subtle">
            {l.coins}: <span className="font-mono text-fg">{COINS.join(", ")}</span>
          </p>
          <table className="mt-3 w-full table-fixed border-separate border-spacing-1 text-center font-mono text-sm">
            <caption className="sr-only">{l.best}</caption>
            <thead>
              <tr>
                {Array.from({ length: AMOUNT + 1 }, (_, sum) => (
                  <th key={sum} scope="col" className="text-xs font-normal text-subtle">
                    {sum}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                {Array.from({ length: AMOUNT + 1 }, (_, sum) => (
                  <td
                    key={sum}
                    className={clsx(
                      "h-10 rounded-sm border transition-all duration-300",
                      state.path?.includes(sum)
                        ? "border-success bg-success-soft"
                        : state.sum === sum
                          ? "border-accent bg-accent-soft"
                          : state.from === sum
                            ? "border-warning bg-warning-soft"
                            : "border-border",
                    )}
                  >
                    {state.best[sum] ?? ""}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          <p className="mt-2 min-h-10 font-mono text-xs break-words text-muted">{state.formula}</p>
        </div>
      )}
    />
  );
}
