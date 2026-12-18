---
title: Web Performance
summary: A page is fast when it feels fast, on an ordinary phone with an ordinary connection. This lesson shows the three measurements that count, how to find the real brake before optimising, and the measures that nearly always help.
objectives:
  - Explain LCP, INP and CLS
  - Distinguish measurements in the laboratory from those of real visitors
  - Improve loading, reacting and stability in a targeted way
  - Interpret percentiles instead of averages
---

## Why speed counts {#why}

Nobody praises a page for being fast. But many leave one that is slow, above all on a phone and before they have seen anything. You yourself notice little of it, because you have a fast computer, a good connection and a server right next door. Your visitors sit on a train with a phone that cost a fifth of yours. Performance is therefore also a question of fairness. And it begins not with clever tricks but with measuring.

:::beginner
Imagine a restaurant. When are you satisfied with the service? Not only when the bill comes at the end. There are three moments:

1. **Something is on the table soon.** Not necessarily everything, but the main thing. On the web this is the **LCP** (Largest Contentful Paint), the moment when the largest visible content appears.
2. **If you wave, somebody reacts.** You do not need the coffee at once, but at least a nod. This is the **INP** (Interaction to Next Paint), the time from a tap to a visible reaction.
3. **Nobody moves the table while you are eating.** This is the **CLS** (Cumulative Layout Shift), the jumping of the page while it loads.

| Measurement | Good           | Bad              |
| ----------- | -------------- | ---------------- |
| LCP         | up to 2.5 s    | over 4 s         |
| INP         | up to 200 ms   | over 500 ms      |
| CLS         | up to 0.1      | over 0.25        |

Together these three are called the **Core Web Vitals**.
:::

:::deep

## What an LCP consists of {#lcp-parts}

The time up to the largest content can be divided into four parts:

1. **Time to first byte**: until the server answers
2. **Load delay**: until the browser discovers the picture at all
3. **Load duration**: until it has arrived
4. **Render delay**: until it is displayed

Often the second part is the problem. If a picture is inserted only by JavaScript or stands in a CSS file, the browser finds it late. In the HTML with `fetchpriority="high"` it starts at once. Whoever only compresses the picture shortens the third part and wonders why hardly anything changes.

## Long tasks {#long-tasks}

Every piece of JavaScript that runs longer than 50 milliseconds without a break is a **long task**. A tap that falls within it has to wait. Divide the work, and in between let the browser have its turn, with `await scheduler.yield()` or `setTimeout`. First show the reaction, and only then calculate the expensive part.

## Hydration {#hydration}

Pages rendered on the server appear early but react only when their JavaScript has been loaded and connected. In between lies a phase in which buttons look finished and do nothing. Less JavaScript in the browser, for example with Server Components or islands, shortens it.

## Early hints {#hints}

`<link rel="preconnect">` establishes a connection in advance, and `<link rel="preload">` loads something the browser would discover late, such as a font. Use both sparingly. If everything is important, nothing is.
:::

## First measure {#measuring}

There are two kinds of data, and you need both:

|                | Laboratory                                  | Field                                         |
| -------------- | ------------------------------------------- | --------------------------------------------- |
| What?          | One visit, simulated                        | Thousands of real visits                      |
| Tools          | Lighthouse, Performance panel               | Search Console, `web-vitals`, RUM services    |
| Good for       | Finding causes, comparing before and after  | Knowing whether there is a problem at all     |
| Weakness       | Does not show how it is for your visitors   | Does not explain why                          |

The field tells you **what**, the laboratory **why**. Simulate a slower processor and a slower network in the laboratory, otherwise you are testing your own computer.

## Percentiles, not averages {#percentiles}

If nine visitors wait one second and one waits eleven, the average is two seconds. Nobody experienced that. The Core Web Vitals use the **75th percentile**: three quarters of the visits were at least this good.

```js title="percentile.js" runnable
function percentile(values, p) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil((p / 100) * sorted.length) - 1];
}

const seconds = [1, 1, 1, 1, 1, 1, 1, 4, 4, 11];
console.log(seconds.reduce((a, b) => a + b) / seconds.length); // 2.6
console.log(percentile(seconds, 50)); // 1
console.log(percentile(seconds, 75)); // 4
```

The average says "2.6", the middle visitor had 1, and for a quarter it took 4 seconds or longer. Only the last line shows the problem.

## Loading faster (LCP) {#loading}

| Measure                                            | Why                                                         |
| -------------------------------------------------- | ----------------------------------------------------------- |
| Pictures as AVIF or WebP, in a suitable size       | Often the largest part of a page                            |
| `srcset` and `sizes`                               | The phone does not receive the picture for the large screen |
| Main picture: `fetchpriority="high"`, never `lazy` | It is needed at once                                        |
| All the others: `loading="lazy"`                   | Are loaded only when somebody scrolls there                 |
| Less JavaScript, divided by page                   | It must not only be loaded but also run                     |
| Caching and a CDN                                  | The fastest request is the one that is not needed           |
| Fonts with `font-display: swap`                    | The text is visible immediately                             |

## Reacting faster (INP) {#reacting}

- Show something **immediately**, such as a pressed button, and do the rest afterwards.
- Divide long calculations, or move them to a worker.
- Do not react to every letter (debounce).
- Do not display ten thousand rows. Only those that are visible are needed (**virtualisation**).
- Check scripts from others. Chat windows, advertising and statistics are often the greatest brake.

## No jumping (CLS) {#stability}

Content jumps when something appears for which no space was reserved:

```html
<img src="tea.jpg" alt="A cup of tea" width="800" height="600" />
```

With `width` and `height` the browser knows the proportions beforehand, even if CSS changes the size. For advertising and late content reserve the space with `min-height` or `aspect-ratio`. And never insert anything **above** what somebody is reading, unless they have asked for it.

## Setting a budget {#budget}

Pages do not become slow in a day but a little with every package. Set a limit and have it checked automatically: "At most 170 KB of JavaScript for the start." If a change exceeds it, the test fails, and you talk about it **before** it goes live.

## Common mistakes {#mistakes}

:::mistake[Optimising without measuring]
Three days for a function that takes 2 milliseconds. First find the biggest brake, then solve exactly that one.
:::

:::mistake[Looking only at the Lighthouse score]
It is one simulated visit. 100 points do not help if real visitors wait. Look at the field data.
:::

:::mistake[loading="lazy" on everything]
The main picture is then loaded later, and the LCP gets worse.
:::

:::mistake[Testing on your own laptop]
Use a medium-priced phone, or simulate one with a processor slowed down four to six times.
:::

## Practice {#practice}

::exercise{slug="performance-percentile"}

::exercise{slug="performance-predict-average"}

::exercise{slug="performance-fix-image"}

::exercise{slug="performance-complete-terms"}

::exercise{slug="performance-right-measure"}

::exercise{slug="performance-virtual-list"}

## Check your knowledge {#check}

::knowledge-check
