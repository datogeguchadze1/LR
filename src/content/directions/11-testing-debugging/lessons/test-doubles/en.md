---
title: Test Doubles
summary: A test should not send real emails, wait for real hours or depend on a foreign server. Stand-ins take over these parts. This lesson shows stubs, spies and fakes, how to control time, and when too many stand-ins make a test worthless.
objectives:
  - Distinguish stubs, spies, mocks and fakes
  - Pass in dependencies so that they can be replaced
  - Control time and the network in tests
  - Recognise when a test checks only its own stand-ins
---

## Why stand-ins {#why}

Imagine you test the function that charges a customer and sends a receipt. With the real parts every test run would cost money, annoy somebody with an email, take seconds and fail whenever the payment service has a bad day. Besides, you could hardly test what happens when the payment is refused. With stand-ins the test is fast, free and repeatable, and you can produce every situation at the press of a button.

:::beginner
In a film, a **stunt double** jumps out of the window instead of the star. From a distance they look the same, but nobody gets hurt.

In a test a small object of your own takes the place of the real one:

```js title="receipt.test.js"
test("sends a receipt after paying", async () => {
  const sent = [];
  const mailer = { send: async (to, text) => sent.push({ to, text }) }; // the double

  await finishOrder({ email: "ana@example.com", total: 20 }, mailer);

  expect(sent).toEqual([{ to: "ana@example.com", text: "Thank you! Total: 20" }]);
});
```

No email leaves the building. The double only writes down what it was asked to send, and the test looks at it.

This works only because `finishOrder` **receives** the mailer as an argument. If it fetched it by itself, you could not slip in a double.
:::

:::deep

## Replacing whole modules {#module-mocks}

If a function imports its dependency directly, Vitest can exchange the module:

```js
vi.mock("./mailer.js", () => ({ send: vi.fn() }));
```

The call is moved to the very top of the file, before all imports. This helps with old code, but it ties the test to the path of a file. For new code passing things in is clearer.

## Outside-in and inside-out {#schools}

Some people check with mocks **how** parts talk to each other ("`save` must be called exactly once"). Others check the **result** with fakes ("afterwards the order is in the store"). Tests of the second kind survive a rebuilding more often, because they know nothing about the individual calls.

## Keeping fakes honest {#contract}

A fake can drift away from reality: the real database rejects a duplicate email address, and the fake accepts it. Run the **same** tests against both, the fake and the real thing (contract tests). Then you notice when they no longer agree.

## Imitating the network {#network}

Instead of replacing `fetch`, you can imitate the server. **Mock Service Worker** intercepts requests at network level. Your code stays unchanged, and the same answers serve in tests, in Storybook and during development.
:::

## The four kinds {#kinds}

| Kind     | What it does                                              | Example                                     |
| -------- | --------------------------------------------------------- | ------------------------------------------- |
| **Stub** | Returns a prepared answer                                 | `getRate: async () => 3.1`                  |
| **Spy**  | Notes how it was called                                   | `sent.push(...)` above                      |
| **Mock** | Expects particular calls and fails otherwise              | `expect(send).toHaveBeenCalledTimes(1)`     |
| **Fake** | Really works, but more simply                             | A store with a `Map` instead of a database  |

In everyday language everything is called a "mock". What matters is knowing what you need: an answer, a record or a working replacement.

## vi.fn: a function with a memory {#vi-fn}

Test frameworks bring a ready-made spy with them. At its core it is a closure with a list:

```js title="spy.js" runnable
function createSpy(implementation = () => undefined) {
  const spy = (...args) => {
    spy.calls.push(args);
    return implementation(...args);
  };
  spy.calls = [];
  return spy;
}

const send = createSpy(() => "sent");
console.log(send("ana", "hello")); // sent
send("luka", "hi");

console.log(send.calls.length); // 2
console.log(send.calls[1][0]); // luka
```

With Vitest it looks like this:

```js
const send = vi.fn().mockResolvedValue("sent");

await finishOrder(order, { send });

expect(send).toHaveBeenCalledWith("ana@example.com", expect.stringContaining("20"));
expect(send).toHaveBeenCalledTimes(1);
```

With `mockRejectedValue(new Error("offline"))` you produce exactly the error that would be hard to trigger in reality.

## Passing in dependencies {#injection}

Everything that comes from outside should come in through a parameter. A default value keeps the ordinary call convenient:

```js title="inject.js" runnable
function createToken({ random = Math.random, now = Date.now } = {}) {
  return `${now()}-${Math.floor(random() * 1000)}`;
}

console.log(createToken({ random: () => 0.5, now: () => 100 })); // 100-500
console.log(typeof createToken()); // string
```

In the test you determine chance and time. In the application nobody notices anything. This is called **dependency injection**, a big word for a parameter.

## Turning the clock {#time}

A reminder after 24 hours cannot be tested by waiting. Let the framework take over the clock:

```js
vi.useFakeTimers();

const remind = vi.fn();
scheduleReminder(remind);

vi.advanceTimersByTime(24 * 60 * 60 * 1000); // a day in a millisecond
expect(remind).toHaveBeenCalledOnce();

vi.useRealTimers(); // do not forget, preferably in afterEach
```

With `vi.setSystemTime(new Date("2026-02-28"))` you also test what happens at the end of the month or in a leap year.

## Where the border lies {#boundaries}

Replace what is **outside** your program: the network, the database, the clock, chance, emails, payments. Leave your own functions real. Whoever replaces everything gets a test like this:

```js
test("calculates the total", () => {
  const calculator = { sum: vi.fn().mockReturnValue(20) };
  expect(getTotal(calculator)).toBe(20); // checks only that 20 is 20
});
```

It is always green, even if the calculation is wrong.

## Common mistakes {#mistakes}

:::mistake[Replacing the thing that is being tested]
Then the test checks the double. Leave the function in question untouched.
:::

:::mistake[Checking every call]
"First `open`, then `read`, then `close`" breaks with every rebuilding, although nothing is broken. Check the result.
:::

:::mistake[Not cleaning up afterwards]
A spy or an artificial clock remains active for the next test. Use `vi.restoreAllMocks()` and `vi.useRealTimers()` in `afterEach`.
:::

:::mistake[A double that does not exist in reality]
If the double returns `{ name }` and the real API returns `{ full_name }`, all the tests are green and the application is broken. Copy real answers and check them with types.
:::

## Practice {#practice}

::exercise{slug="doubles-build-spy"}

::exercise{slug="doubles-predict-calls"}

::exercise{slug="doubles-fix-untestable"}

::exercise{slug="doubles-complete-vitest"}

::exercise{slug="doubles-which-kind"}

::exercise{slug="doubles-fake-clock"}

## Check your knowledge {#check}

::knowledge-check
