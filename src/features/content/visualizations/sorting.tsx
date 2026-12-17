"use client";

import { clsx } from "clsx";
import { useMemo } from "react";
import { useI18n } from "@/lib/i18n/client";
import { StepPlayer, type Step } from "./player";

type Algorithm = "bubble" | "selection" | "insertion";
type State = {
  values: number[];
  compare: number[];
  swap: number[];
  sorted: number[];
  comparisons: number;
  writes: number;
};

const INPUT = [7, 3, 9, 1, 6, 2, 8, 4];

/** Runs the algorithm on a copy and records a frame for every comparison and write. */
export function sortingSteps(algorithm: Algorithm, input: number[] = INPUT): Step<State>[] {
  const a = [...input];
  const steps: Step<State>[] = [];
  let comparisons = 0;
  let writes = 0;
  const sorted = new Set<number>();
  const frame = (compare: number[], swap: number[], en: string, ka: string) =>
    steps.push({
      state: { values: [...a], compare, swap, sorted: [...sorted], comparisons, writes },
      description: { en, ka },
    });

  frame(
    [],
    [],
    `Start with ${a.length} unsorted values.`,
    `ვიწყებთ ${a.length} დაუხარისხებელი მნიშვნელობით.`,
  );

  if (algorithm === "bubble") {
    for (let end = a.length - 1; end > 0; end--) {
      let swapped = false;
      for (let i = 0; i < end; i++) {
        comparisons++;
        frame([i, i + 1], [], `Compare ${a[i]} and ${a[i + 1]}.`, `ვადარებთ ${a[i]}-ს და ${a[i + 1]}-ს.`);
        if (a[i] > a[i + 1]) {
          [a[i], a[i + 1]] = [a[i + 1], a[i]];
          writes += 2;
          swapped = true;
          frame(
            [],
            [i, i + 1],
            `${a[i + 1]} is larger, so the two values swap.`,
            `${a[i + 1]} მეტია, ამიტომ ორი მნიშვნელობა ადგილს იცვლის.`,
          );
        }
      }
      sorted.add(end);
      frame(
        [],
        [],
        `The largest remaining value has bubbled to position ${end + 1}; it is final.`,
        `დარჩენილთაგან უდიდესმა მნიშვნელობამ ${end + 1}-ე პოზიციამდე "ამოტივტივდა"; ის საბოლოოა.`,
      );
      if (!swapped) {
        for (let k = 0; k < end; k++) sorted.add(k);
        frame(
          [],
          [],
          "No swaps in this pass, so the array is already sorted. Bubble sort can stop early.",
          "ამ გავლაში არცერთი ჩანაცვლება არ მომხდარა, ამიტომ მასივი უკვე დახარისხებულია. Bubble sort-ს შეუძლია ადრე გაჩერდეს.",
        );
        break;
      }
    }
    sorted.add(0);
  } else if (algorithm === "selection") {
    for (let i = 0; i < a.length - 1; i++) {
      let min = i;
      for (let j = i + 1; j < a.length; j++) {
        comparisons++;
        frame(
          [min, j],
          [],
          `Is ${a[j]} smaller than the current minimum ${a[min]}?`,
          `${a[j]} ნაკლებია მიმდინარე მინიმუმზე, ${a[min]}-ზე?`,
        );
        if (a[j] < a[min]) min = j;
      }
      if (min !== i) {
        [a[i], a[min]] = [a[min], a[i]];
        writes += 2;
        frame(
          [],
          [i, min],
          `Swap the minimum ${a[i]} into position ${i + 1}.`,
          `მინიმუმი ${a[i]} ${i + 1}-ე პოზიციაზე გადაგვაქვს.`,
        );
      }
      sorted.add(i);
      frame(
        [],
        [],
        `Position ${i + 1} now holds its final value.`,
        `${i + 1}-ე პოზიციაზე ახლა საბოლოო მნიშვნელობაა.`,
      );
    }
    sorted.add(a.length - 1);
  } else {
    sorted.add(0);
    for (let i = 1; i < a.length; i++) {
      const key = a[i];
      let j = i - 1;
      frame(
        [i],
        [],
        `Take ${key} and insert it into the sorted part on the left.`,
        `ვიღებთ ${key}-ს და მარცხნივ დახარისხებულ ნაწილში ვსვამთ.`,
      );
      while (j >= 0) {
        comparisons++;
        frame([j, j + 1], [], `Compare ${a[j]} with ${key}.`, `ვადარებთ ${a[j]}-ს ${key}-სთან.`);
        if (a[j] <= key) break;
        a[j + 1] = a[j];
        writes++;
        frame(
          [],
          [j + 1],
          `${a[j]} is larger, so it shifts one place right.`,
          `${a[j]} მეტია, ამიტომ ერთი პოზიციით მარჯვნივ იწევს.`,
        );
        j--;
      }
      a[j + 1] = key;
      writes++;
      for (let k = 0; k <= i; k++) sorted.add(k);
      frame(
        [],
        [j + 1],
        `${key} lands in position ${j + 2}; the first ${i + 1} values are sorted.`,
        `${key} ${j + 2}-ე პოზიციაზე ხვდება; პირველი ${i + 1} მნიშვნელობა დახარისხებულია.`,
      );
    }
  }
  frame(
    [],
    [],
    `Done: ${comparisons} comparisons and ${writes} writes.`,
    `დასრულდა: ${comparisons} შედარება და ${writes} ჩაწერა.`,
  );
  return steps;
}

const names = {
  en: {
    bubble: "Bubble sort",
    selection: "Selection sort",
    insertion: "Insertion sort",
    comparisons: "Comparisons",
    writes: "Writes",
  },
  ka: {
    bubble: "Bubble sort",
    selection: "Selection sort",
    insertion: "Insertion sort",
    comparisons: "შედარებები",
    writes: "ჩაწერები",
  },
};

export default function SortingVisualization({ scenario }: { scenario?: string }) {
  const { locale } = useI18n();
  const algorithm: Algorithm = scenario === "bubble" || scenario === "selection" ? scenario : "insertion";
  const steps = useMemo(() => sortingSteps(algorithm), [algorithm]);
  const max = Math.max(...INPUT);
  const l = names[locale];
  return (
    <StepPlayer
      title={{ en: names.en[algorithm], ka: names.ka[algorithm] }}
      steps={steps}
      render={(state) => (
        <div>
          <div className="flex h-48 items-end gap-2" role="img" aria-label={state.values.join(", ")}>
            {state.values.map((v, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <div
                  className={clsx(
                    "w-full rounded-t-sm transition-all duration-300",
                    state.swap.includes(i)
                      ? "bg-warning"
                      : state.compare.includes(i)
                        ? "bg-accent"
                        : state.sorted.includes(i)
                          ? "bg-success"
                          : "bg-surface-3",
                  )}
                  style={{ height: `${(v / max) * 100}%` }}
                />
                <span className="font-mono text-xs tabular-nums">{v}</span>
              </div>
            ))}
          </div>
          <dl className="mt-3 flex gap-6 text-xs text-subtle">
            <div>
              <dt className="inline">{l.comparisons}: </dt>
              <dd className="inline font-mono text-fg">{state.comparisons}</dd>
            </div>
            <div>
              <dt className="inline">{l.writes}: </dt>
              <dd className="inline font-mono text-fg">{state.writes}</dd>
            </div>
          </dl>
        </div>
      )}
    />
  );
}
