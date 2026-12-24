"use client";

import { clsx } from "clsx";
import { useMemo } from "react";
import { useI18n } from "@/lib/i18n/client";
import { StepPlayer, type Step } from "./player";

type State = { low: number; high: number; mid?: number; found?: number; looks: number };

export const code = `function indexOfSorted(values, target) {
  let low = 0;
  let high = values.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (values[mid] === target) return mid;
    if (values[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}`;

const VALUES = [3, 8, 12, 17, 21, 26, 34, 41, 55, 63, 78];

export function binarySearchSteps(values: number[], target: number): Step<State>[] {
  const steps: Step<State>[] = [];
  let low = 0;
  let high = values.length - 1;
  let looks = 0;
  const frame = (line: number, state: Partial<State>, en: string, ka: string) =>
    steps.push({ line, state: { low, high, looks, ...state }, description: { en, ka } });

  frame(
    3,
    {},
    `We are looking for ${target} in ${values.length} sorted values. At first, it could be anywhere.`,
    `ვეძებთ ${target}-ს ${values.length} დალაგებულ მნიშვნელობაში. თავიდან ის ნებისმიერ ადგილას შეიძლება იყოს.`,
  );
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const value = values[mid];
    looks++;
    frame(
      6,
      { mid },
      `The middle between ${low} and ${high} is ${mid}. There stands ${value}.`,
      `${low}-სა და ${high}-ს შორის შუა არის ${mid}. იქ ${value} დგას.`,
    );
    if (value === target) {
      frame(
        7,
        { mid, found: mid },
        `Found at index ${mid}, after looking at only ${looks} of ${values.length} values.`,
        `ნაპოვნია ინდექსზე ${mid}. ${values.length} მნიშვნელობიდან მხოლოდ ${looks} შევამოწმეთ.`,
      );
      return steps;
    }
    if (value < target) {
      low = mid + 1;
      frame(
        8,
        {},
        `${value} is too small. Everything to the left of it is even smaller, so the left half is out.`,
        `${value} ძალიან პატარაა. მის მარცხნივ ყველაფერი კიდევ უფრო პატარაა, ამიტომ მარცხენა ნახევარი გამოირიცხა.`,
      );
    } else {
      high = mid - 1;
      frame(
        9,
        {},
        `${value} is too large. Everything to the right of it is even larger, so the right half is out.`,
        `${value} ძალიან დიდია. მის მარჯვნივ ყველაფერი კიდევ უფრო დიდია, ამიტომ მარჯვენა ნახევარი გამოირიცხა.`,
      );
    }
  }
  frame(
    11,
    {},
    `low is now larger than high, so no place is left. ${target} is not there, and the result is -1.`,
    `low ახლა high-ზე მეტია, ანუ ადგილი აღარ დარჩა. ${target} იქ არ არის და შედეგი -1-ია.`,
  );
  return steps;
}

const text = {
  en: { title: "Binary search", looks: "Values looked at" },
  ka: { title: "Binary search (ორობითი ძებნა)", looks: "შემოწმებული მნიშვნელობები" },
};

/** scenario "missing" searches for a value that is not in the list. */
export default function BinarySearchVisualization({ scenario }: { scenario?: string }) {
  const { locale } = useI18n();
  const l = text[locale];
  const target = scenario === "missing" ? 40 : 41;
  const steps = useMemo(() => binarySearchSteps(VALUES, target), [target]);
  return (
    <StepPlayer
      title={{ en: `${text.en.title}: ${target}`, ka: `${text.ka.title}: ${target}` }}
      steps={steps}
      code={code}
      render={(state) => (
        <div>
          <ol className="flex gap-0.5 sm:gap-1.5" aria-label={VALUES.join(", ")}>
            {VALUES.map((value, i) => {
              const out = i < state.low || i > state.high;
              return (
                <li key={value} className="min-w-0 flex-1 text-center font-mono">
                  <span
                    className={clsx(
                      "block rounded-sm border py-2 text-xs tabular-nums transition-all duration-300",
                      state.found === i
                        ? "border-success bg-success-soft text-fg"
                        : state.mid === i
                          ? "border-accent bg-accent-soft text-fg"
                          : out
                            ? "border-dashed border-border text-subtle line-through"
                            : "border-border-strong text-fg",
                    )}
                  >
                    {value}
                  </span>
                  <span className="mt-1 block text-[0.625rem] text-subtle">{i}</span>
                  <span className="block min-h-8 text-[0.625rem] leading-4 text-accent">
                    {[i === state.low && "low", i === state.high && "high"].filter(Boolean).map((name) => (
                      <span key={String(name)} className="block">
                        {name}
                      </span>
                    ))}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-2 text-xs text-subtle">
            {l.looks}: <span className="font-mono text-fg">{state.looks}</span>
          </p>
        </div>
      )}
    />
  );
}
