---
title: React-ის სიჩქარე
summary: React სწრაფია, მაგრამ დიდი გვერდი მაინც შეიძლება შენელდეს. ამ გაკვეთილში ნახავ, რატომ რენდერდება კომპონენტები, როგორ იპოვო ნელი ადგილი, როგორ აირიდო სამუშაო კომპონენტების კარგი განლაგებით და როდის გეხმარება memo, useCallback, transition-ები და დაგვიანებული ჩატვირთვა.
objectives:
  - კომპონენტის რენდერის მიზეზების დასახელება
  - გაზომვა გაუმჯობესებამდე
  - რენდერების არიდება state-ის კარგი განლაგებით, memo-თი და useCallback-ით
  - გვერდის სხარტად შენარჩუნება transition-ებით, დაგვიანებული ჩატვირთვითა და windowing-ით
---

## რენდერი დახატვა არ არის {#why}

როცა state იცვლება, React კომპონენტს თავიდან იძახებს **და მის შიგნით ყველა კომპონენტსაც**. ეს მფლანგველობას ჰგავს, მაგრამ ჩვეულებრივ უწყინარია: ფუნქციის გამოძახებას მიკროწამები სჭირდება, React კი DOM-ის მხოლოდ იმ ნაწილებს ცვლის, რომლებიც მართლა განსხვავდება. გვერდი მხოლოდ მაშინ ნელდება, როცა ბევრი რამ ერთად იყრის თავს: ასობით კომპონენტი, ძვირი გამოთვლა და ეს ყველაფერი ყოველ კლავიშზე.

ამიტომ პირველი წესია: **ჯერ გაზომე**. კომპონენტების უმეტესობას ამ გაკვეთილიდან არაფერი სჭირდება.

:::beginner
წარმოიდგინე სკოლა. დირექტორი ცხრილში ერთ გაკვეთილს ცვლის და **მთელ** ცხრილს ყოველი კლასისთვის თავიდან ბეჭდავს. სამ კლასზე ეს არავის აწუხებს. სამასზე სჯობს ჯერ იკითხო: "თქვენთან საერთოდ შეიცვალა რამე?" ზუსტად ამას აკეთებს `memo`:

```jsx title="memo.jsx" runnable
import { memo, useState } from "react";

const SchoolClass = memo(function SchoolClass({ name, lesson }) {
  console.log("printing for", name);
  return (
    <li>
      {name}: {lesson}
    </li>
  );
});

function App() {
  const [lesson, setLesson] = useState("Maths");

  return (
    <>
      <button onClick={() => setLesson(lesson === "Maths" ? "Music" : "Maths")}>Change 5a</button>
      <ul>
        <SchoolClass name="5a" lesson={lesson} />
        <SchoolClass name="5b" lesson="History" />
        <SchoolClass name="5c" lesson="Sport" />
      </ul>
    </>
  );
}
```

დააკვირდი, რა წერია კონსოლში გაშვების შემდეგ, და დააჭირე ღილაკს: თავიდან მხოლოდ `5a` იბეჭდება. `memo` ახალ props-ს ძველს ადარებს. თუ ყველა ერთნაირია, React წინა შედეგს ტოვებს.
:::

:::deep

## როდის რენდერდება კომპონენტი? {#under-the-hood}

პირველი ჯერის შემდეგ ზუსტად სამი მიზეზი არსებობს:

1. მისი საკუთარი **state** შეიცვალა.
2. მისი **მშობელი** დარენდერდა. `memo`-ს გარეშე მნიშვნელობა არ აქვს, შეიცვალა თუ არა props.
3. **კონტექსტს**, რომელსაც ის კითხულობს, ახალი მნიშვნელობა აქვს.

ანუ "props შეიცვალა" ცალკე მიზეზი არ არის: props მხოლოდ მაშინ იცვლება, როცა მშობელი რენდერდება.

მეორე პუნქტს გამონაკლისი აქვს. თუ React **იმავე ელემენტის ობიექტს** ხვდება, რაც წინა ჯერზე, მას ტოვებს. ამიტომაა `children` ასე ძვირფასი: მასში მყოფი ელემენტები ვიღაც ზემოთ მდგომმა შექმნა, რომელიც არ დარენდერებულა.

## Transition-ები {#concurrent}

React-ს რენდერის შეწყვეტა შეუძლია. `startTransition`-ში მოქცეული განახლება არასასწრაფოდ ითვლება: თუ ამასობაში კლავიშს დააჭერენ, React ნახევრად მზა სამუშაოს გვერდზე დებს, კლავიშს ამუშავებს და შემდეგ თავიდან იწყებს. სამუშაო არ მცირდება, მაგრამ გვერდი სხარტი რჩება. თავად ტექსტური ველის state transition-ში არასდროს უნდა იყოს, რადგან კრეფა ყოველთვის სასწრაფოა.

## React Compiler {#compiler}

React Compiler აწყობის ხელსაწყოა, რომელიც დამახსოვრებას ავტომატურად სვამს, უფრო ზუსტად, ვიდრე ხელით შეძლებდი. პროექტებში, რომლებიც მას იყენებს, `memo`, `useMemo` და `useCallback` მხოლოდ განსაკუთრებულ შემთხვევებში გჭირდება. ის გულისხმობს, რომ შენი კომპონენტები წესებს იცავს: სუფთაა და props-სა და state-ს არ ცვლის. არასწორ ადგილას მდგარ state-ს, უსასრულო სიებსა და დიდ bundle-ებს ის ვერ უშველის.
:::

## გაზომვა {#measure}

1. გაიმეორე პრობლემა **production build**-ში. შემუშავების რეჟიმში React რამდენჯერმე ნელია.
2. ჩაიწერე მოქმედება React Developer Tools-ის **Profiler**-ით. ის აჩვენებს, რომელი კომპონენტები დარენდერდა, რამდენ ხანს და რატომ.
3. ეძებე **ერთი** გრძელი ზოლი. ჩვეულებრივ ეს ერთი კომპონენტი ან სიაა.

წამში 60 კადრის დროს ერთი კადრი დაახლოებით 16 მილიწამს გრძელდება. თუ სამუშაო ამაში ეტევა, ვერავინ ვერაფერს ამჩნევს და არც შენ გჭირდება რამის შეცვლა.

## ჯერ განალაგე, მერე დაიმახსოვრე {#composition}

საუკეთესო გაუმჯობესებებს ხშირად განსაკუთრებული ფუნქცია არ სჭირდება. თუ state მხოლოდ ერთ კუთხეშია საჭირო, იქ ჩასვი. აქ state რომ `App`-ში ყოფილიყო, ყოველი დაჭერა დიდ დიაგრამასაც დაარენდერებდა:

```jsx title="state-down.jsx" runnable
import { useState } from "react";

function BigChart() {
  console.log("BigChart renders");
  return <p>A chart with 5000 points</p>;
}

// The state lies here and not in App.
function Panel({ children }) {
  const [open, setOpen] = useState(true);
  return (
    <section>
      <button onClick={() => setOpen(!open)}>{open ? "Make smaller" : "Make larger"}</button>
      <div style={{ padding: open ? 24 : 4, border: "1px solid gray" }}>{children}</div>
    </section>
  );
}

function App() {
  return (
    <Panel>
      <BigChart />
    </Panel>
  );
}
```

რამდენჯერმე დააჭირე: `BigChart` თავიდან არ რენდერდება, სრულიად `memo`-ს გარეშე. `Panel` თავის state-ს ცვლის, მაგრამ მისი `children` `App`-იდან მოდის, `App` კი არ დარენდერებულა.

## memo და useCallback {#memo}

`memo` ყოველ prop-ს `Object.is`-ით ადარებს. ტექსტები და რიცხვები პრობლემა არ არის. ობიექტები, მასივები და ფუნქციები კი ყოველ რენდერზე **ახალია** და მაშინ შედარებას აზრი აღარ აქვს. `useCallback` ფუნქციას იმახსოვრებს, როგორც `useMemo` შედეგს:

```jsx title="callback.jsx" runnable
import { memo, useCallback, useState } from "react";

const Row = memo(function Row({ id, votes, onVote }) {
  console.log("row", id);
  return (
    <li>
      Song {id}: {votes} <button onClick={() => onVote(id)}>Vote</button>
    </li>
  );
});

function App() {
  const [votes, setVotes] = useState({ 1: 0, 2: 0, 3: 0 });

  const vote = useCallback((id) => {
    setVotes((current) => ({ ...current, [id]: current[id] + 1 }));
  }, []);

  return (
    <ul>
      {[1, 2, 3].map((id) => (
        <Row key={id} id={id} votes={votes[id]} onVote={vote} />
      ))}
    </ul>
  );
}
```

აქ სამი რამ ერთად მუშაობს:

- `Row` `memo`-შია გახვეული.
- `vote` ყოველთვის ერთი და იგივე ფუნქციაა. `[]`-ით ეს მხოლოდ იმიტომ მუშაობს, რომ `setVotes` ფუნქციას იღებს და `votes`-ის წაკითხვა არ სჭირდება.
- `Row` `id`-ს იღებს და `onVote(id)`-ს თავად იძახებს. `onVote={() => vote(id)}`-ით ყოველ სტრიქონს ისევ ახალი ფუნქცია ექნებოდა.

`useCallback` მიმღებთან `memo`-ს **გარეშე** არაფერს იძლევა: კომპონენტი მაინც რენდერდება.

## გვერდი სხარტი რჩება {#responsive}

თუ სამუშაოს ვერ აირიდებ, ხელი მაინც არ უნდა შეგიშალოს. `useDeferredValue` ნელ ნაწილს ჩამორჩენის უფლებას აძლევს:

```jsx title="deferred.jsx" runnable
import { memo, useDeferredValue, useState } from "react";

function SlowItem({ text }) {
  const end = performance.now() + 1;
  while (performance.now() < end); // pretends to be expensive
  return <li>{text}</li>;
}

const SlowList = memo(function SlowList({ query }) {
  const items = Array.from({ length: 150 }, (_, i) => `${query || "Item"} ${i + 1}`);
  return (
    <ul>
      {items.map((text) => (
        <SlowItem key={text} text={text} />
      ))}
    </ul>
  );
});

function App() {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);

  return (
    <>
      <label>
        Search <input value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <div style={{ opacity: query === deferred ? 1 : 0.5 }}>
        <SlowList query={deferred} />
      </div>
    </>
  );
}
```

სწრაფად აკრიფე: ველი მაშინვე რეაგირებს, სია კი მიჰყვება. `const [isPending, startTransition] = useTransition()`-ით იმავეს აღწევ, თუ state-ს თავად ცვლი, მაგალითად, ჩანართებს შორის გადასვლისას.

## მოგვიანებით ჩატვირთვა {#lazy}

კოდი, რომელიც თავიდან არავის სჭირდება, თავიდან არც უნდა ჩაიტვირთოს. `lazy` კომპონენტს მხოლოდ მაშინ ჩამოტვირთავს, როცა ის ჩნდება, `Suspense` კი ამასობაში სხვა რამეს აჩვენებს:

```jsx
import { lazy, Suspense } from "react";

const Editor = lazy(() => import("./Editor.jsx"));

function Page({ editing }) {
  return editing ? (
    <Suspense fallback={<p>Loading the editor...</p>}>
      <Editor />
    </Suspense>
  ) : (
    <Preview />
  );
}
```

ათასობით სტრიქონიანი სიები კი? ყველას ერთად ვერავინ ხედავს. **Windowing** მხოლოდ ხილული ნაწილის სტრიქონებს აჩვენებს. ამას ისეთი ბიბლიოთეკები აკეთებს, როგორიც TanStack Virtual-ია, ბოლო სავარჯიშოში კი პატარა ვერსიას თავად ააწყობ.

## რა როდის გეხმარება? {#overview}

| რას ხედავ Profiler-ში                                  | წამალი                                          |
| ------------------------------------------------------ | ----------------------------------------------- |
| მთელი გვერდი რენდერდება, თუმცა ერთი კუთხე იცვლება      | ჩამოწიე state ქვემოთ ან გადაეცი `children`      |
| ბევრი სტრიქონი რენდერდება, თუმცა ერთი შეიცვალა         | `memo` და ფუნქციებისთვის `useCallback`          |
| ერთი გამოთვლა დიდხანს გრძელდება                        | `useMemo`                                       |
| ნელი ნაწილის გამო კრეფა იჭედება                        | `useDeferredValue` ან `useTransition`           |
| DOM-ში ათასობით ელემენტია                              | Windowing ან გვერდებად დაყოფა                   |
| პირველი შესვლა დიდხანს გრძელდება                       | `lazy`, უფრო პატარა პაკეტები                    |

## ხშირი შეცდომები {#mistakes}

:::mistake[memo ახალ ობიექტებთან]
`<Row style={{ color: "red" }} />` ყოველთვის ახალ ობიექტს იღებს, ამიტომ `memo` არასდროს გამოტოვებს. მუდმივი ობიექტები კომპონენტის გარეთ გაიტანე.
:::

:::mistake[ყველაფრის დამახსოვრება ყოველი შემთხვევისთვის]
ყოველი `useCallback` კოდს აგრძელებს და შედარებას მოითხოვს. გაზომვის გარეშე არ იცი, მოაქვს თუ არა რამე სარგებელი.
:::

:::mistake[შემთხვევითი key-ები]
`key={Math.random()}` ყოველ რენდერზე ყოველ სტრიქონს აგდებს და თავიდან აწყობს. ეს ნელია, აკრეფილი ტექსტი კი იკარგება.
:::

:::mistake[გაზომვა შემუშავების რეჟიმში]
შემუშავების ვერსია და StrictMode დროს ამახინჯებს. მხოლოდ production build-ით იმსჯელე.
:::

## პრაქტიკა {#practice}

ამ სავარჯიშოებში კომპონენტები რენდერისას კონსოლში წერს, ტესტები კი ითვლის.

::exercise{slug="react-memo-rows"}

::exercise{slug="react-predict-renders"}

::exercise{slug="react-fix-slow-typing"}

::exercise{slug="react-complete-lazy"}

::exercise{slug="react-why-render"}

::exercise{slug="react-window-list"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
