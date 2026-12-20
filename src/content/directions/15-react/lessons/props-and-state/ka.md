---
title: Props და state
summary: Props ის არის, რასაც კომპონენტს აძლევენ, state კი ის, რაც მას ახსოვს. ამ გაკვეთილში ნახავ, როგორ მუშაობს ეს ორი ერთად, რატომ არ კმარა ცვლადი, რატომ უნდა ჩაანაცვლო state და არასდროს შეცვალო და სად არის მისი ადგილი, როცა რამდენიმე კომპონენტს სჭირდება.
objectives:
  - props-ისა და state-ის გარჩევა
  - useState-ის გამოყენება და იმის ახსნა, როდის ითვლება კომპონენტი თავიდან
  - state-ში ობიექტებისა და მასივების განახლება ძველის შეუცვლელად
  - საერთო state-ის გადატანა უახლოეს საერთო მშობელში
---

## ორი სახის მონაცემი {#why}

აქამდე შენი კომპონენტები ყოველთვის ერთსა და იმავეს აჩვენებდა. ნამდვილი გვერდები კი რეაგირებს: მთვლელი იზრდება, მენიუ იხსნება, პროდუქტი კალათაში გადადის. ამისთვის კომპონენტს **მეხსიერება** სჭირდება. React მკაცრად ასხვავებს ორი სახის მონაცემს:

|                     | Props          | State                |
| ------------------- | -------------- | -------------------- |
| საიდან მოდის?       | მშობლისგან     | თავად კომპონენტისგან |
| ვის შეუძლია შეცვლა? | მხოლოდ მშობელს | მხოლოდ კომპონენტს    |

თუ რომელიმე მათგანი იცვლება, React კომპონენტს თავიდან ითვლის.

:::beginner
წარმოიდგინე ყავის აპარატი. **Props** ქარხნული პარამეტრებია: ფერი, მოდელი, ავზის ზომა. აპარატი მათ ვერ შეცვლის. **State** ის არის, რაც გამოყენებისას იცვლება: რამდენი წყალი დარჩა, ჩართულია თუ არა.

state-ს `useState`-ით ქმნი:

```jsx title="counter.jsx" runnable
import { useState } from "react";

function App() {
  const [count, setCount] = useState(0);

  return <button onClick={() => setCount(count + 1)}>Clicked {count} times</button>;
}
```

გაუშვი მაგალითი და დააჭირე ღილაკს. `useState(0)` ორ რამეს გაძლევს:

1. `count`: მიმდინარე მნიშვნელობა. თავიდან ის `0`-ია.
2. `setCount`: ფუნქცია, რომლითაც ახალ მნიშვნელობას აყენებ.

როცა `setCount`-ს იძახებ, React `App`-ს თავიდან იძახებს, ახლა უკვე ახალი მნიშვნელობით, და გვერდს აახლებს. DOM-ს შენ საერთოდ არ ეხები.
:::

:::deep

## სად ცხოვრობს state? {#under-the-hood}

`App` ფუნქციაა და მისი ცვლადები ყოველი გამოძახების ბოლოს ქრება. ამიტომ state ფუნქციის შიგნით კი არა, React-თან ინახება და მიბმულია **ხის იმ ადგილზე**, სადაც კომპონენტი დგას. გვერდიგვერდ მდგომ ორ `<Counter />`-ს ორი ცალკე მეხსიერება აქვს. თუ კომპონენტი ხიდან ქრება, მისი state-იც ქრება.

React-მა შენი ცვლადების სახელები არ იცის. ერთ კომპონენტში რამდენიმე `useState`-ს ის მხოლოდ **თანმიმდევრობით** არჩევს. აქედან მოდის hook-ების წესები: გამოიძახე ისინი მხოლოდ კომპონენტის ან სხვა hook-ის ზედა დონეზე და არასდროს `if`-ში, ციკლში ან ადრეული `return`-ის შემდეგ.

## Batching {#batching}

`setCount` მაშინვე არაფერს ცვლის. ის შეკვეთას ტოვებს, React კი ყველა შეკვეთას ერთად ამუშავებს, როცა შენი დამმუშავებელი დასრულდება. ერთ დამმუშავებელში სამი გამოძახება **ერთ** ახალ გამოთვლას იწვევს. იგივე ხდება ტაიმერებშიც და `await`-ის შემდეგაც.

თუ ახალი მნიშვნელობა `Object.is`-ის მიხედვით ძველის იგივეა, React ჩვეულებრივ სამუშაოს აღარ ასრულებს. სწორედ ამიტომ არ მოქმედებს ობიექტის ადგილზე შეცვლა: ის იგივე ობიექტად რჩება.

## state-ის განულება key-ით {#reset}

`key` სიების გარეთაც გამოსადეგია. `<Profile key={userId} />` React-ს ეუბნება, რომ სხვა მომხმარებელი სხვა კომპონენტია. ძველი state იშლება და ყველა ველი ცარიელი იწყება.
:::

## Props მხოლოდ წასაკითხია {#props}

კომპონენტს შეუძლია props წაიკითხოს, მაგრამ არ უნდა შეცვალოს. ნაგულისხმევი მნიშვნელობები დესტრუქტურიზაციაში იწერება, ის კი, რასაც გამხსნელ და დამხურავ ტეგებს შორის წერ, `children`-ად მოდის:

```jsx title="props.jsx" runnable
function Card({ title, color = "steelblue", children }) {
  return (
    <section style={{ borderLeft: `4px solid ${color}`, paddingLeft: 12 }}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function App() {
  return (
    <>
      <Card title="Weather">
        <p>Sunny, 24 degrees</p>
      </Card>
      <Card title="Traffic" color="tomato">
        <p>Congestion on the bridge</p>
      </Card>
    </>
  );
}
```

`children`-ის წყალობით `Card` ჩარჩოა, რომელმაც არ უნდა იცოდეს, რა დევს მასში. ასე ხშირად ააწყობ განლაგებებს, დიალოგებსა და ღილაკებს.

## რატომ არ კმარა ცვლადი {#variables}

```jsx title="variable.jsx" runnable
function App() {
  let count = 0;

  function add() {
    count = count + 1;
    console.log("count is", count);
  }

  return <button onClick={add}>Clicked {count} times</button>;
}
```

კონსოლში რიცხვი იზრდება, გვერდი კი 0-ზე რჩება. ამას ორი მიზეზი აქვს: React ვერ ამჩნევს, რომ ცვლადი შეიცვალა, და `App`-ის მომდევნო გამოძახებისას ცვლადი ისევ 0-დან დაიწყებოდა. state ორივეს აგვარებს.

## State კადრია {#snapshot}

**ერთი** გამოთვლის ფარგლებში `count` მუდმივია. `setCount` მას არ ცვლის, არამედ ახალ გამოთვლას უკვეთავს:

```jsx title="snapshot.jsx" runnable
import { useState } from "react";

function App() {
  const [count, setCount] = useState(0);

  function wrong() {
    setCount(count + 1);
    setCount(count + 1);
    console.log("still the old value:", count);
  }

  function right() {
    setCount((c) => c + 1);
    setCount((c) => c + 1);
  }

  return (
    <>
      <p>{count}</p>
      <button onClick={wrong}>Twice with a value</button>
      <button onClick={right}>Twice with a function</button>
    </>
  );
}
```

თუ `count` 0-ია, `wrong` ორჯერ უკვეთავს "გახადე 1". `right` კი **ფუნქციას** გადასცემს: "აიღე უახლესი მნიშვნელობა და ერთი დაუმატე". გამოიყენე ეს ფორმა ყოველთვის, როცა ახალი მნიშვნელობა ძველზეა დამოკიდებული. მაშინ სულერთია, რამდენი შეკვეთაა.

## ობიექტები და მასივები: ჩაანაცვლე და ნუ შეცვლი {#immutable}

React ცვლილებას იმით ცნობს, რომ **ახალი** ობიექტი გაჩნდა. `user.name = "Luka"` ძველს ცვლის და React განსხვავებას ვერ ხედავს. ამიტომ ყოველთვის ქმნი ასლს, რომელშიც ცვლილებაა:

```jsx title="immutable.jsx" runnable
import { useState } from "react";

function App() {
  const [tasks, setTasks] = useState([
    { id: 1, text: "Buy bread", done: false },
    { id: 2, text: "Write to Ana", done: false },
  ]);

  function toggle(id) {
    setTasks(tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)));
  }

  function remove(id) {
    setTasks(tasks.filter((task) => task.id !== id));
  }

  return (
    <ul>
      {tasks.map((task) => (
        <li key={task.id}>
          {task.done ? <s>{task.text}</s> : task.text}{" "}
          <button onClick={() => toggle(task.id)}>Done</button>{" "}
          <button onClick={() => remove(task.id)}>Delete</button>
        </li>
      ))}
    </ul>
  );
}
```

| რა გინდა         | ასე არა               | ასე კი                            |
| ---------------- | --------------------- | --------------------------------- |
| დამატება         | `list.push(x)`        | `[...list, x]`                    |
| წაშლა            | `list.splice(i, 1)`   | `list.filter((e) => e.id !== id)` |
| ჩანაწერის შეცვლა | `list[i].done = true` | `list.map(...)` ასლით             |
| დალაგება         | `list.sort()`         | `list.toSorted()`                 |
| ობიექტის შეცვლა  | `user.name = "Ana"`   | `{ ...user, name: "Ana" }`        |

## ნუ შეინახავ იმას, რისი გამოთვლაც შეგიძლია {#derived}

თუ state-ში სიასაც ინახავ **და** მის სიგრძესაც, ყოველ ჯერზე ორივე უნდა განაახლო და ერთ დღეს ერთ-ერთი დაგავიწყდება. ასეთი მნიშვნელობები რენდერისას გამოთვალე:

```jsx
const [tasks, setTasks] = useState([]);
const open = tasks.filter((task) => !task.done).length; // not state
```

დაუსვი საკუთარ თავს სამი კითხვა. მნიშვნელობა სულ ერთი და იგივეა? მშობლისგან მოდის? სხვა მნიშვნელობებიდან გამოითვლება? თუ ერთი პასუხი მაინც "კი"-ა, ეს state **არ არის**.

## საერთო state {#lifting}

ორ კომპონენტს ერთი და იგივე მნიშვნელობა სჭირდება? მაშინ ის მათ უახლოეს საერთო მშობელს ეკუთვნის. მშობელი ქვემოთ გადასცემს **მნიშვნელობას** და **ფუნქციას**, რომლითაც შვილები თავის სურვილს ატყობინებენ:

```jsx title="lifting.jsx" runnable
import { useState } from "react";

function SizeButtons({ size, onChange }) {
  return ["S", "M", "L"].map((option) => (
    <button key={option} disabled={option === size} onClick={() => onChange(option)}>
      {option}
    </button>
  ));
}

function Price({ size }) {
  const prices = { S: 10, M: 12, L: 15 };
  return <p>Price: {prices[size]} €</p>;
}

function App() {
  const [size, setSize] = useState("M");

  return (
    <>
      <SizeButtons size={size} onChange={setSize} />
      <Price size={size} />
    </>
  );
}
```

მონაცემები **ქვემოთ** მიედინება props-ად, სურვილები კი **ზემოთ** მიდის ფუნქციის გამოძახებებად. ამას state-ის აწევა (lifting state up) ჰქვია. ზომა მხოლოდ ერთ ადგილას ინახება, ამიტომ ღილაკები და ფასი ყოველთვის თანხმდება.

## ხშირი შეცდომები {#mistakes}

:::mistake[ფუნქციის გამოძახება გადაცემის ნაცვლად]
`onClick={setCount(count + 1)}` რენდერისას სრულდება, ეს ახალ რენდერს იწყებს და ასე უსასრულოდ. დაწერე `onClick={() => setCount(count + 1)}`.
:::

:::mistake[ახალი მნიშვნელობის მაშინვე წაკითხვა]
`setCount(5)`-ის შემდეგ ამ დამმუშავებელში `count`-ს ისევ ძველი მნიშვნელობა აქვს. თუ ახალი გჭირდება, ჯერ საკუთარ ცვლადში ჩაწერე.
:::

:::mistake[props-ის state-ში კოპირება]
`const [name, setName] = useState(props.name)` prop-ს მხოლოდ **პირველად** იყენებს. თუ მშობელი მერე სხვა სახელს გადასცემს, არაფერი იცვლება. გამოიყენე prop პირდაპირ.
:::

:::mistake[Hook-ები პირობებში]
`if (open) { useState(...) }` არღვევს თანმიმდევრობას, რომლითაც React hook-ებს ცნობს. ყოველთვის კომპონენტის დასაწყისში გამოიძახე.
:::

## პრაქტიკა {#practice}

ტესტები შენს ღილაკებს აჭერს და შემდეგ გვერდს უყურებს.

::exercise{slug="react-counter"}

::exercise{slug="react-predict-updates"}

::exercise{slug="react-fix-favourites"}

::exercise{slug="react-complete-state"}

::exercise{slug="react-what-is-state"}

::exercise{slug="react-accordion"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
