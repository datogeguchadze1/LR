---
title: Ref-ები და useMemo
summary: ზოგჯერ კომპონენტმა რაღაც უნდა დაიმახსოვროს ისე, რომ გვერდი არ შეიცვალოს, მაგალითად, ტაიმერის ნომერი, ან ნამდვილი DOM ელემენტი სჭირდება, რომ ფოკუსი მასზე გადაიტანოს. ამისთვისაა ref-ები. useMemo კი ძვირი გამოთვლის შედეგს იმახსოვრებს, სანამ მისი შემადგენელი ნაწილები არ შეიცვლება.
objectives:
  - არჩევანი state-ს, ref-სა და ჩვეულებრივ ცვლადს შორის
  - DOM ელემენტებთან ref-ით მისვლა, ფოკუსის გადატანა, გადახვევა და გაზომვა
  - ძვირი გამოთვლების დამახსოვრება useMemo-თი
  - იმის ამოცნობა, როდის არ გვარგებს useMemo
---

## დამახსოვრება ჩვენების გარეშე {#why}

state-ს ორი თვისება აქვს: შემდეგ რენდერამდე ცოცხლობს და ყოველი ცვლილება გვერდს აახლებს. ჩვეულებრივ ორივე გჭირდება. მაგრამ ზოგი მნიშვნელობა თავად კომპონენტის გარდა არავის ეხება: ჩართული ტაიმერის ნომერი, ბოლო დაჭერის დრო, მიმართვა შესაყვან ველზე. state-ში რომ ყოფილიყო, ყოველი ცვლილება ზედმეტ რენდერს გამოიწვევდა. ცვლადში რომ ყოფილიყო, შემდეგი რენდერის მერე გაქრებოდა. ამ სიცარიელეს **ref-ები** ავსებს.

:::beginner
state შესასვლელში დაკიდებული განცხადებების დაფაა: თუ იქ რამე იცვლება, ყველა იხედება. ref შენს **ჯიბეში** ჩადებული ფურცელია: ნებისმიერ დროს წაიკითხავ და შეცვლი, მაგრამ სხვა ვერავინ ამჩნევს.

```jsx title="focus.jsx" runnable
import { useRef } from "react";

function App() {
  const field = useRef(null);

  return (
    <>
      <input ref={field} aria-label="Your message" />{" "}
      <button onClick={() => field.current.focus()}>Write a message</button>
    </>
  );
}
```

გაუშვი მაგალითი და დააჭირე ღილაკს: კურსორი ველში გადახტება.

1. `useRef(null)` ქმნის ობიექტს ზუსტად ერთი თვისებით: `current`.
2. `ref={field}` React-ს ეუბნება, რომ მასში **ნამდვილი DOM ელემენტი** ჩადოს.
3. დამმუშავებელში `field.current` თავად `<input>`-ია, ყველა იმ მეთოდით, რომლებსაც DOM-იდან იცნობ.
:::

:::deep

## რა არის ref სინამდვილეში {#under-the-hood}

`useRef(x)` ყოველ რენდერზე ერთსა და იმავე ობიექტს `{ current: x }` გაძლევს. მეტი მასში არაფერია. React მას არ აკვირდება და `current`-ის შეცვლა არაფერს იწვევს. თავადაც ააწყობდი: `useState(() => ({ current: x }))[0]`.

`ref={...}`-ს React **commit**-ის დროს ავსებს: მას შემდეგ, რაც DOM შეიცვალა, და ეფექტების შესრულებამდე. ამიტომ პირველი რენდერისას `current` ჯერ კიდევ `null`-ია. როცა ელემენტი ქრება, React მას ისევ `null`-ზე აბრუნებს.

## რენდერისას არა {#render}

რენდერისას `current` არც წაიკითხო და არც ჩაწერო. რენდერი props-იდან და state-იდან სუფთა გამოთვლა უნდა იყოს, React-ს კი შეუძლია გაიმეოროს ან გადააგდოს. მნიშვნელობა, რომელიც ნაჩვენებზე მოქმედებს, state-ია. ერთადერთი გამონაკლისი ერთჯერადი მომზადებაა: `if (ref.current === null) ref.current = new Map()`.

## ფუნქცია ref-ად {#callback}

`ref` ფუნქციასაც იღებს. ფუნქცია ელემენტს მაშინვე იღებს, როგორც კი ის გაჩნდება, React 19-დან კი დასუფთავების ფუნქციის დაბრუნებაც შეუძლია. ეს გამოსადეგია სიებისთვის, სადაც ელემენტების რაოდენობა უცნობია:

```jsx
<li
  ref={(element) => {
    rows.current.set(item.id, element);
    return () => rows.current.delete(item.id);
  }}
/>
```
:::

## state, ref თუ ცვლადი? {#compare}

|                                       | `useState` | `useRef` | `let` |
| ------------------------------------- | ---------- | -------- | ----- |
| შემდეგ რენდერამდე ცოცხლობს            | კი         | კი       | არა   |
| ცვლილება გვერდს აახლებს               | კი         | არა      | არა   |
| ახალი მნიშვნელობა მაშინვე იკითხება    | არა        | კი       | კი    |

მაგალითი სამივეს გვერდიგვერდ აჩვენებს. თითოეულ ღილაკს რამდენჯერმე დააჭირე, შემდეგ კი პირველს:

```jsx title="compare.jsx" runnable
import { useRef, useState } from "react";

function App() {
  const [state, setState] = useState(0);
  const ref = useRef(0);
  let variable = 0;

  return (
    <>
      <button onClick={() => setState(state + 1)}>State: {state}</button>{" "}
      <button
        onClick={() => {
          ref.current += 1;
          console.log("ref is", ref.current);
        }}
      >
        Ref
      </button>{" "}
      <button
        onClick={() => {
          variable += 1;
          console.log("variable is", variable);
        }}
      >
        Variable
      </button>
    </>
  );
}
```

ref თვლას აგრძელებს. ცვლადი კი თავიდან იწყებს, როგორც კი state შეიცვლება.

## ტაიმერის დამახსოვრება {#timer}

ტიპური გამოყენებაა ლოდინი, სანამ ვიღაც კრეფას დაასრულებს. ყოველი კლავიში წინა ტაიმერს აუქმებს, ამიტომ ტაიმერის ნომერი შუალედურ რენდერებს უნდა გადაურჩეს:

```jsx title="debounce.jsx" runnable
import { useRef, useState } from "react";

function App() {
  const [text, setText] = useState("");
  const timer = useRef(null);

  function change(event) {
    const next = event.target.value;
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => console.log("search for", next), 500);
  }

  return (
    <label>
      Search <input value={text} onChange={change} />
    </label>
  );
}
```

სწრაფად აკრიფე: მხოლოდ ერთი ძებნა იწყება, ბოლო კლავიშიდან ნახევარ წამში.

## მუშაობა DOM-თან {#dom}

ref-ებით იმას აკეთებ, რისი აღწერაც JSX-ში შეუძლებელია: ფოკუსი, გადახვევა, გაზომვა, ვიდეოს გაშვება ან ელემენტის გადაცემა ბიბლიოთეკისთვის, რომელმაც React-ის შესახებ არაფერი იცის. ორი წესი:

- DOM-ით ნუ შეცვლი იმას, რასაც React მართავს. თუ React-ის შექმნილ ელემენტს წაშლი, React შემდეგ განახლებაზე წაიბორძიკებს.
- თუ გინდა მიხვიდე ელემენტთან, რომელიც state-ის ცვლილებით ახლა ჩნდება, **ეფექტში** დაელოდე. დამმუშავებელში ის ჯერ არ არსებობს.

შენს კომპონენტს შეუძლია ref გადასცეს. React 19-ში `ref` სრულიად ჩვეულებრივი prop-ია:

```jsx title="own-input.jsx" runnable
import { useRef } from "react";

function Field({ label, ref }) {
  return (
    <label>
      {label} <input ref={ref} />
    </label>
  );
}

function App() {
  const street = useRef(null);

  return (
    <>
      <Field label="Name" /> <Field label="Street" ref={street} />{" "}
      <button onClick={() => street.current.focus()}>To the street</button>
    </>
  );
}
```

## გამოთვლების დამახსოვრება useMemo-თი {#memo}

ყოველ რენდერზე კომპონენტში ყველაფერი თავიდან ითვლება. ჩვეულებრივ ეს ისე სწრაფია, რომ ვერავინ ამჩნევს. თუ ნელია, `useMemo` შედეგს იმახსოვრებს:

```jsx title="memo.jsx" runnable
import { useMemo, useState } from "react";

function countPrimes(max) {
  console.log("calculating up to", max);
  let count = 0;
  for (let n = 2; n <= max; n++) {
    let prime = true;
    for (let d = 2; d * d <= n && prime; d++) prime = n % d !== 0;
    if (prime) count++;
  }
  return count;
}

function App() {
  const [max, setMax] = useState(20000);
  const [dark, setDark] = useState(false);
  const primes = useMemo(() => countPrimes(max), [max]);

  return (
    <div style={{ background: dark ? "#222" : "#fff", color: dark ? "#fff" : "#222", padding: 12 }}>
      <p>
        {primes} prime numbers up to {max}
      </p>
      <button onClick={() => setMax(max + 10000)}>More</button>{" "}
      <button onClick={() => setDark(!dark)}>Change colours</button>
    </div>
  );
}
```

ფერების შეცვლა თავიდან არაფერს ითვლის, რადგან `max` იგივე დარჩა. ბოლოს დაწერილი სია იმავე წესებს მისდევს, რასაც `useEffect`-თან: ის ასახელებს ყველაფერს, რასაც ფუნქცია იყენებს.

`useMemo` **სიჩქარის** დამხმარეა და მეტი არაფერი. შენი პროგრამა მის გარეშეც სწორი უნდა იყოს. ის მოითხოვს მეხსიერებას, შედარებას ყოველ რენდერზე და ხაზს, რომელიც ვიღაცამ უნდა წაიკითხოს. ორ შემთხვევაში ღირს: გამოთვლა შესამჩნევად ნელია, ან შედეგი ობიექტია, რომელიც იგივე უნდა დარჩეს, მაგალითად, როგორც ეფექტის დამოკიდებულება. ამაზე მეტს სიჩქარის გაკვეთილი გაჩვენებს.

## ხშირი შეცდომები {#mistakes}

:::mistake[ref-ის ჩვენება გვერდზე]
`<p>{ref.current}</p>` არ ახლდება, რადგან React ცვლილებას ვერ ამჩნევს. რაც ჩანს, ის state-ია.
:::

:::mistake[current-ის დავიწყება]
`field.focus()` ვარდება, რადგან `field` მხოლოდ კონტეინერია. ელემენტი `field.current`-შია.
:::

:::mistake[useMemo ყველგან]
`useMemo(() => price * count, [price, count])` თავად გამრავლებაზე ნელია. ჯერ გაზომე, მერე დაიმახსოვრე.
:::

:::mistake[დამოკიდებულებები, რომლებიც ყოველთვის ახალია]
`useMemo(() => sort(items), [{ order }])` ყოველ ჯერზე ითვლის, რადგან სიაში ჩაწერილი ობიექტი ყოველ ჯერზე ახალია. მიუთითე მარტივი მნიშვნელობა: `[items, order]`.
:::

## პრაქტიკა {#practice}

::exercise{slug="react-focus-search"}

::exercise{slug="react-predict-ref"}

::exercise{slug="react-fix-autosave"}

::exercise{slug="react-complete-ref"}

::exercise{slug="react-ref-or-state"}

::exercise{slug="react-memo-ranking"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
