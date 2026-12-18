---
title: Integration and End-to-End Tests
summary: Every part can work on its own and the whole still fail. Integration tests check how parts work together, and end-to-end tests use the finished application like a person. This lesson shows both, with Playwright, and how to avoid tests that sometimes fail for no reason.
objectives:
  - Choose the right kind of test for a question
  - Test an API together with its database
  - Write an end-to-end test with Playwright
  - Recognise the causes of unreliable tests and remove them
---

## Why unit tests are not enough {#why}

There is a well-known picture of two drawers. Each opens perfectly on its own, but they stand at right angles to each other, and the first blocks the second. Both unit tests were green. In software it is the same: the form sends `firstName`, the server expects `first_name`, and each side has tested itself in exemplary fashion with a double. Only a test that uses both really together notices it.

:::beginner
Think of building a car.

- **Unit test**: a single screw is checked. It takes a second.
- **Integration test**: the engine and the gearbox are put together and started on a test bench.
- **End-to-end test**: somebody gets in, turns the key and drives round the block.

Why not only the last one? If the car does not start, you do not know which of two thousand parts is to blame. And one drive takes longer than checking a thousand screws.

So you need a **mixture**: many small tests, some in the middle and a few drives round the block for the most important journeys.
:::

:::deep

## Pyramid or trophy {#pyramid}

The classic **test pyramid** recommends many unit tests, fewer integration tests and very few end-to-end tests. The **testing trophy** shifts the emphasis to the middle, because in web applications most mistakes occur at the joints, and modern tools have made these tests fast. What matters is not the picture but the question: which test gives me the most confidence per second of running time?

## Isolation with a real database {#database}

A fake database does not know constraints, transactions or SQL mistakes. It is better to use a real one in a container, for example with **Testcontainers**. So that the tests do not disturb each other, run each in a transaction that is rolled back at the end, or give each worker its own schema.

## Logging in once {#auth-state}

If every end-to-end test begins by filling in the login form, this costs minutes. Log in once through the interface, save the cookies (`storageState`), and let all the others start with them. The login itself gets a test of its own.

## Seeing differences {#visual}

`expect(page).toHaveScreenshot()` compares the page pixel by pixel with a saved picture. That finds shifted layouts that no other test notices. The pictures must, however, always be created in the same environment, because fonts look different on every system.
:::

## Three kinds compared {#comparison}

|                           | Unit             | Integration                        | End-to-end                        |
| ------------------------- | ---------------- | ---------------------------------- | --------------------------------- |
| Checks                    | One function     | Several parts together             | The whole application             |
| Duration                  | Milliseconds     | Tenths of a second to seconds      | Several seconds                   |
| In the case of an error   | Shows the line   | Shows the area                     | Shows only "does not work"        |
| How many?                 | Many             | Some                               | Few, the most important journeys  |

## An integration test {#integration}

Start the real server on a free port and talk to it by HTTP:

```js title="teas.test.js"
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";

let server, base;

beforeAll(async () => {
  server = createApp({ database: testDatabase }).listen(0); // 0: any free port
  base = `http://localhost:${server.address().port}`;
});
afterAll(() => server.close());
beforeEach(() => testDatabase.clear());

test("a new tea appears in the list", async () => {
  const created = await fetch(`${base}/teas`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Sencha" }),
  });
  expect(created.status).toBe(201);

  const list = await (await fetch(`${base}/teas`)).json();
  expect(list.items.map((tea) => tea.name)).toEqual(["Sencha"]);
});
```

Routing, reading the body, validation, SQL and the response format are all checked in a single test. Also test the unpleasant cases: without a login, with somebody else's number, with broken input.

## An end-to-end test {#e2e}

**Playwright** controls a real browser:

```js title="order.spec.js"
import { expect, test } from "@playwright/test";

test("somebody can order a tea", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("link", { name: "Sencha" }).click();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await page.getByLabel("Email").fill("ana@example.com");
  await page.getByRole("button", { name: "Order" }).click();

  await expect(page.getByRole("heading", { name: "Thank you" })).toBeVisible();
});
```

It reads like instructions for a person. This is intended.

## Finding elements like a person {#locators}

| Prefer                                     | Rather not                  | Reason                                          |
| ------------------------------------------ | --------------------------- | ----------------------------------------------- |
| `getByRole("button", { name: "Order" })`   | `.btn-primary:nth-child(3)` | Survives a new design and checks accessibility  |
| `getByLabel("Email")`                      | `#input-7`                  | Fails if the label is missing, and rightly so   |
| `getByText("Thank you")`                   | `div > div > p`             | It is what people see                           |
| `getByTestId("chart")`                     |                             | An emergency exit, if there is nothing visible  |

Whoever searches by role and label notices on the side whether a screen reader finds the button.

## Waiting without sleeping {#waiting}

The most frequent cause of unreliable tests is waiting for a fixed time. Two seconds are too long on your computer and too short on an overloaded server. Wait for a **condition**:

```js title="wait-until.js" runnable
async function waitUntil(check, { timeout = 1000, interval = 10 } = {}) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, interval));
  }
  throw new Error("Condition not met in time");
}

let ready = false;
setTimeout(() => (ready = true), 30);

await waitUntil(() => ready);
console.log("ready:", ready); // ready: true
```

Playwright does this by itself. `click()` waits until the button is visible and enabled, and `expect(...).toBeVisible()` checks again and again until it is true or the time is up.

## Tests that sometimes fail {#flaky}

A **flaky** test is green today and red tomorrow, although nobody has changed anything. It is worse than none, because after a short time nobody takes red seriously any more. Typical causes:

| Cause                                    | Remedy                                          |
| ---------------------------------------- | ----------------------------------------------- |
| Fixed waiting times                      | Wait for a condition                            |
| Shared data                              | Let every test create its own                   |
| Dependence on the order                  | Run in a random order as a check                |
| Real foreign servers                     | Imitate them                                    |
| Dates and time zones                     | Fix the clock                                   |

Automatic repetition in CI hides the problem. Use it only to **find** flaky tests, and then repair or delete them.

## If it fails in CI {#ci}

On the server you cannot watch. Have a **trace** recorded for failed tests (`trace: "on-first-retry"`). With `npx playwright show-trace` you afterwards go through every step, with pictures, network and console, as if you had been there.

## Common mistakes {#mistakes}

:::mistake[Testing everything end to end]
The tests take an hour, break with every change and nobody runs them. Check individual rules with unit tests.
:::

:::mistake[waitForTimeout(2000)]
Slow **and** unreliable. Wait for something visible.
:::

:::mistake[Tests that build on one another]
"Test 3 needs the user from test 1" means that nothing can be run alone or in parallel.
:::

:::mistake[Running against real data]
One mistake, and real customers receive emails. Use an environment of your own with invented data.
:::

## Practice {#practice}

::exercise{slug="e2e-wait-until"}

::exercise{slug="e2e-predict-layers"}

::exercise{slug="e2e-fix-shared-data"}

::exercise{slug="e2e-complete-playwright"}

::exercise{slug="e2e-right-level"}

::exercise{slug="e2e-flaky-report"}

## Check your knowledge {#check}

::knowledge-check
