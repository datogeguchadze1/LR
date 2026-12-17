/**
 * A small Jest-style `expect` for exercise tests. This file is also serialised
 * into the sandbox (see sandbox-source.ts), so it must be self-contained:
 * no imports, no references to outer variables.
 */
export function createExpect() {
  function format(value: unknown): string {
    try {
      if (typeof value === "string") return JSON.stringify(value);
      if (typeof value === "function") return `[Function ${value.name || "anonymous"}]`;
      if (typeof value === "bigint") return `${value}n`;
      if (value === undefined) return "undefined";
      if (typeof value === "number" && !Number.isFinite(value)) return String(value);
      if (value instanceof Map) return `Map(${JSON.stringify([...value.entries()])})`;
      if (value instanceof Set) return `Set(${JSON.stringify([...value])})`;
      if (value instanceof Error) return `${value.name}: ${value.message}`;
      return JSON.stringify(value) ?? String(value);
    } catch {
      return String(value);
    }
  }

  function deepEqual(a: unknown, b: unknown, seen = new WeakMap<object, unknown>()): boolean {
    if (Object.is(a, b)) return true;
    if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
    if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
    if (seen.get(a) === b) return true;
    seen.set(a, b);
    if (a instanceof Date) return a.getTime() === (b as Date).getTime();
    if (a instanceof RegExp) return String(a) === String(b);
    if (a instanceof Map) {
      const mb = b as Map<unknown, unknown>;
      if (a.size !== mb.size) return false;
      for (const [k, v] of a) if (!mb.has(k) || !deepEqual(v, mb.get(k), seen)) return false;
      return true;
    }
    if (a instanceof Set) {
      const sb = b as Set<unknown>;
      if (a.size !== sb.size) return false;
      for (const v of a) if (!sb.has(v)) return false;
      return true;
    }
    const ka = Reflect.ownKeys(a);
    const kb = Reflect.ownKeys(b);
    if (ka.length !== kb.length) return false;
    for (const key of ka) {
      if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
      if (
        !deepEqual((a as Record<PropertyKey, unknown>)[key], (b as Record<PropertyKey, unknown>)[key], seen)
      )
        return false;
    }
    return true;
  }

  class AssertionError extends Error {
    constructor(
      message: string,
      public expected?: string,
      public actual?: string,
    ) {
      super(message);
      this.name = "AssertionError";
    }
  }

  function makeMatchers(actual: unknown, negate: boolean) {
    const check = (pass: boolean, description: string, expected?: unknown, showActual = true) => {
      if (pass === negate) {
        throw new AssertionError(
          `Expected ${format(actual)} ${negate ? "not " : ""}${description}`,
          expected === undefined ? undefined : format(expected),
          showActual ? format(actual) : undefined,
        );
      }
    };
    return {
      toBe: (expected: unknown) => check(Object.is(actual, expected), `to be ${format(expected)}`, expected),
      toEqual: (expected: unknown) =>
        check(deepEqual(actual, expected), `to equal ${format(expected)}`, expected),
      toBeTruthy: () => check(Boolean(actual), "to be truthy"),
      toBeFalsy: () => check(!actual, "to be falsy"),
      toBeNull: () => check(actual === null, "to be null", null),
      toBeUndefined: () => check(actual === undefined, "to be undefined", undefined),
      toBeDefined: () => check(actual !== undefined, "to be defined"),
      toBeTypeOf: (type: string) => check(typeof actual === type, `to be of type ${type}`, type),
      toBeInstanceOf: (ctor: abstract new (...args: never[]) => unknown) =>
        check(actual instanceof ctor, `to be an instance of ${ctor.name}`),
      toBeGreaterThan: (n: number) => check((actual as number) > n, `to be greater than ${n}`, n),
      toBeGreaterThanOrEqual: (n: number) => check((actual as number) >= n, `to be at least ${n}`, n),
      toBeLessThan: (n: number) => check((actual as number) < n, `to be less than ${n}`, n),
      toBeLessThanOrEqual: (n: number) => check((actual as number) <= n, `to be at most ${n}`, n),
      toBeCloseTo: (n: number, digits = 2) =>
        check(Math.abs((actual as number) - n) < 10 ** -digits / 2, `to be close to ${n}`, n),
      toContain: (item: unknown) =>
        check(
          typeof actual === "string"
            ? actual.includes(String(item))
            : Array.isArray(actual) && actual.includes(item),
          `to contain ${format(item)}`,
          item,
        ),
      toHaveLength: (n: number) =>
        check((actual as { length?: number })?.length === n, `to have length ${n}`, n),
      toHaveProperty: (key: string) =>
        check(actual != null && key in Object(actual), `to have property ${format(key)}`),
      toMatch: (pattern: RegExp | string) =>
        check(
          typeof actual === "string" &&
            (typeof pattern === "string" ? actual.includes(pattern) : pattern.test(actual)),
          `to match ${String(pattern)}`,
          String(pattern),
        ),
      toThrow: (expected?: string | RegExp) => {
        if (typeof actual !== "function") throw new AssertionError("toThrow() expects a function");
        let thrown: unknown;
        let didThrow = false;
        try {
          (actual as () => unknown)();
        } catch (error) {
          didThrow = true;
          thrown = error;
        }
        const message = thrown instanceof Error ? thrown.message : String(thrown);
        const matches =
          didThrow &&
          (expected === undefined ||
            (typeof expected === "string" ? message.includes(expected) : expected.test(message)));
        check(matches, expected === undefined ? "to throw" : `to throw ${String(expected)}`, expected, false);
      },
    };
  }

  type Matchers = ReturnType<typeof makeMatchers>;

  function expect(actual: unknown): Matchers & { not: Matchers; resolves: Promise<Matchers> } {
    return Object.assign(makeMatchers(actual, false), {
      not: makeMatchers(actual, true),
      get resolves() {
        return Promise.resolve(actual).then((value) => makeMatchers(value, false));
      },
    });
  }

  return { expect, format, deepEqual };
}
