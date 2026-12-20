---
title: Context და state-ის მართვა
summary: აპლიკაციის ზრდასთან ერთად state რთულდება და ბევრ ადგილას ხდება საჭირო. useReducer-ით ყველა ცვლილებას ერთ ფუნქციაში აგროვებ, Context-ით კი მნიშვნელობას მთელ ხეს აძლევ ისე, რომ ყოველ კომპონენტში არ ატარებ. ამ გაკვეთილში ნახავ ორივეს, მათ ერთად მუშაობას და იმას, როდის გჭირდება სხვა რამ.
objectives:
  - ცვლილებების action-ებად აღწერა და reducer-ის დაწერა
  - მნიშვნელობის მიწოდება Context-ით და მისი ნებისმიერ სიღრმეზე წაკითხვა
  - Context-ის, reducer-ისა და საკუთარი hook-ის გაერთიანება
  - ყოველი სახის state-ისთვის სწორი ადგილის არჩევა
---

## ზრდის ორი ტკივილი {#why}

პატარა აპლიკაციაში `useState` და props საკმარისია. როცა ის იზრდება, ორი პრობლემა ჩნდება. პირველი: სხვადასხვა ადგილას ათი დამმუშავებელი ერთსა და იმავე კალათას ცვლის და აღარავინ იცის, რა ცვლილებებია შესაძლებელი. მეორე: მომხმარებლის ენა სჭირდება სათაურს, ყოველ ღილაკსა და გვერდის ძირს. ის რვა კომპონენტში გადადის, რომელთაგან შვიდს საერთოდ არ სჭირდება. ამას **prop drilling** ჰქვია.

თითოეულისთვის თითო ხელსაწყო არსებობს: `useReducer` რთული ცვლილებებისთვის, Context დიდი მანძილებისთვის.

:::beginner
წარმოიდგინე სახლი რადიოთი. Context-ის გარეშე შეტყობინება ოთახიდან ოთახში გადადის, სანამ საჭირო ადამიანამდე არ მივა. Context-ით **დინამიკი** გაქვს: ვინც სახლშია და მოსმენა უნდა, პირდაპირ ესმის.

```jsx title="theme.jsx" runnable
import { createContext, useContext, useState } from "react";

const ThemeContext = createContext("light");

function Button({ children, onClick }) {
  const theme = useContext(ThemeContext);
  const dark = theme === "dark";
  return (
    <button onClick={onClick} style={{ background: dark ? "#333" : "#eee", color: dark ? "#fff" : "#111" }}>
      {children}
    </button>
  );
}

function Toolbar() {
  return (
    <p>
      <Button>Save</Button> <Button>Print</Button>
    </p>
  );
}

function App() {
  const [theme, setTheme] = useState("light");

  return (
    <ThemeContext value={theme}>
      <Toolbar />
      <Button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>Theme: {theme}</Button>
    </ThemeContext>
  );
}
```

სამი ნაბიჯია:

1. `createContext("light")` არხს ქმნის. ფრჩხილებში ჩაწერილი მნიშვნელობა მაშინ მოქმედებს, როცა არავინ გადასცემს.
2. `<ThemeContext value={theme}>` ყველაფერს გადასცემს, რაც მის შიგნითაა.
3. `useContext(ThemeContext)` უსმენს.

`Toolbar`-მა თემის შესახებ არაფერი იცის, მაგრამ მის ღილაკებს მაინც სწორი ფერი აქვს.
:::

:::deep

## როგორ მუშაობს Context {#under-the-hood}

`useContext` ხეში ზემოთ ეძებს ამ კონტექსტის **უახლოეს** provider-ს. ამიტომ provider-ების ერთმანეთში ჩადგმა შეიძლება და შიდა თავის ნაწილში გარეთას ფარავს. კომპონენტი, რომელიც `useContext`-ს იძახებს, გამოიწერს კიდეც: თუ მნიშვნელობა `Object.is`-ის მიხედვით იცვლება, React მას თავიდან არენდერებს, მაშინაც, როცა შუალედური კომპონენტები გამოტოვებულია.

აქედან მოდის სიჩქარის ყველაზე ხშირი პრობლემა. `value={{ user, logout }}` provider-ის ყოველ რენდერზე ახალ ობიექტს ქმნის და **ყველა** მსმენელი თავიდან რენდერდება. წამალი: დაიმახსოვრე ობიექტი `useMemo`-თი ან ორ კონტექსტად დაყავი, ერთი მნიშვნელობისთვის და ერთი ფუნქციებისთვის. `useReducer`-ის `dispatch` ყოველთვის ერთი და იგივე ფუნქციაა და ამიტომ ცალკე კონტექსტისთვის იდეალურია.

## რატომ უნდა იყოს reducer სუფთა {#purity}

React-ს შეუძლია reducer ორჯერ გამოიძახოს და `StrictMode`-ში ამას შეგნებულად აკეთებს. თუ ის ძველ state-ს ცვლის, ცვლილება ორჯერ ხდება. ამიტომ reducer მხოლოდ ითვლის: არც მოთხოვნები, არც შემთხვევითი რიცხვები, არც `Date.now()`. ასეთი მნიშვნელობები action-ს მოაქვს.

## use useContext-ის ნაცვლად {#use}

React 19-ში არის ფუნქცია `use(ThemeContext)`. ის იმავეს აკეთებს, მაგრამ პირობებშიც შეიძლება იდგეს და ადრეული `return`-ის შემდეგაც. ეს hook-ების წესების ერთადერთი გამონაკლისია.
:::

## ყველა ცვლილება ერთ ადგილას: useReducer {#reducer}

`useState`-თან დამმუშავებლები ამბობენ, **როგორ** იცვლება state. `useReducer`-თან ისინი მხოლოდ იმას ატყობინებენ, **რა მოხდა**, ახალ state-ს კი აქედან ფუნქცია ითვლის:

```jsx title="reducer.jsx" runnable
import { useReducer } from "react";

function seatsReducer(seats, action) {
  switch (action.type) {
    case "reserved":
      return [...seats, { id: action.id, name: action.name }];
    case "cancelled":
      return seats.filter((seat) => seat.id !== action.id);
    case "cleared":
      return [];
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}

function App() {
  const [seats, dispatch] = useReducer(seatsReducer, []);
  const nextId = Math.max(0, ...seats.map((seat) => seat.id)) + 1;

  return (
    <>
      <button onClick={() => dispatch({ type: "reserved", id: nextId, name: `Guest ${nextId}` })}>
        Reserve
      </button>{" "}
      <button onClick={() => dispatch({ type: "cleared" })}>Clear</button>
      <ul>
        {seats.map((seat) => (
          <li key={seat.id}>
            {seat.name} <button onClick={() => dispatch({ type: "cancelled", id: seat.id })}>Cancel</button>
          </li>
        ))}
      </ul>
    </>
  );
}
```

- **Action** ობიექტია `type`-ით, რომელიც აღწერს, რა მოხდა, და ამისთვის საჭირო მონაცემებით.
- **Reducer** ძველ state-სა და action-ს იღებს და **ახალ** state-ს აბრუნებს. ის არაფერს ცვლის, ზუსტად როგორც მასივების მეთოდი `reduce`, საიდანაც სახელი აქვს.
- `dispatch` action-ს reducer-ს უგზავნის.

Reducer ჩვეულებრივი ფუნქციაა React-ის გარეშე. ერთი ხაზით შეამოწმებ: `seatsReducer([], { type: "cleared" })`.

| `useState`                                  | `useReducer`                                      |
| ------------------------------------------- | ------------------------------------------------- |
| დამოუკიდებელი, მარტივი მნიშვნელობები        | რამდენიმე მნიშვნელობა, რომლებიც ერთად იცვლება     |
| ცოტა ადგილი, სადაც რამე იცვლება             | ბევრი მოვლენა ბევრ ადგილას                        |
| ნაკლები კოდი                                | ყველა შესაძლო ცვლილება ერთ სიაში იკითხება         |

## ორივე ერთად {#together}

აპლიკაციის დიდ ნაწილებს ხშირად ასეთი აგებულება აქვს: reducer ინახავს state-ს, Context ანაწილებს, საკუთარი hook კი წვდომას მოსახერხებელსა და უსაფრთხოს ხდის:

```jsx title="together.jsx" runnable
import { createContext, useContext, useReducer } from "react";

const CartContext = createContext(null);

function cartReducer(cart, action) {
  if (action.type === "added") return { ...cart, [action.name]: (cart[action.name] ?? 0) + 1 };
  if (action.type === "emptied") return {};
  throw new Error(`Unknown action: ${action.type}`);
}

function CartProvider({ children }) {
  const [cart, dispatch] = useReducer(cartReducer, {});
  return <CartContext value={{ cart, dispatch }}>{children}</CartContext>;
}

function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart needs a <CartProvider>");
  return context;
}

function Product({ name }) {
  const { dispatch } = useCart();
  return <button onClick={() => dispatch({ type: "added", name })}>{name}</button>;
}

function CartInfo() {
  const { cart, dispatch } = useCart();
  const count = Object.values(cart).reduce((sum, n) => sum + n, 0);
  return (
    <p>
      In the cart: {count} <button onClick={() => dispatch({ type: "emptied" })}>Empty</button>
    </p>
  );
}

function App() {
  return (
    <CartProvider>
      <CartInfo />
      <Product name="Tea" /> <Product name="Cake" />
    </CartProvider>
  );
}
```

`useCart`-ში შემოწმება ამართლებს. თუ ვინმეს provider დაავიწყდა, ნათელ შეტყობინებას წაიკითხავს და არა "Cannot read properties of null"-ს.

რადგან `CartProvider` თავის შიგთავსს `children`-ად იღებს, კალათის შეცვლისას მხოლოდ მსმენელები რენდერდება თავიდან და არა ყველაფერი, რაც მის შიგნითაა.

## რომელი state სად უნდა იყოს? {#where}

Context ყველაფრის საწყობი არ არის. სანამ მას მიმართავ, სცადე უფრო მარტივი: გადაატარე props ორ ან სამ დონეზე ან გადაეცი მზა ელემენტები `children`-ად. დანარჩენისთვის ეს ცხრილი დაგეხმარება:

| state-ის სახე                               | ადგილი                                             |
| ------------------------------------------- | -------------------------------------------------- |
| მხოლოდ ერთი კომპონენტისთვის                 | `useState` იქვე                                    |
| მეზობლებისთვის                              | საერთო მშობელი                                     |
| იშვიათად იცვლება, ყველგან საჭიროა           | Context: ენა, თემა, შესული მომხმარებელი            |
| ფილტრი, გვერდი, არჩეული ჩანართი             | მისამართი (URL), რომ ბმულებმა და "უკან" იმუშაოს    |
| სერვერის მონაცემები                         | TanStack Query ან framework                        |
| დიდი, ხშირად ცვალებადი, ბევრგან საჭირო      | ბიბლიოთეკა, მაგალითად, Zustand ან Redux Toolkit    |

ბოლო სტრიქონის ბიბლიოთეკები Context-ის ერთ პრობლემას აგვარებს: მათი მსმენელები state-ის **ნაწილს** იწერენ და თავიდან მხოლოდ მაშინ რენდერდებიან, როცა ეს ნაწილი იცვლება.

## ხშირი შეცდომები {#mistakes}

:::mistake[state-ის შეცვლა reducer-ში]
`state.items.push(item); return state;` იმავე ობიექტს აბრუნებს. React ცვლილებას ვერ ხედავს და თავიდან არაფერს არენდერებს. დააბრუნე ახალი.
:::

:::mistake[კონტექსტის შექმნა კომპონენტის შიგნით]
მაშინ ყოველ რენდერზე ახალი არხი ჩნდება და provider-ს ვერავინ პოულობს. `createContext` ყოველთვის ფაილის ზედა დონეზე დგას.
:::

:::mistake[provider-ის გვერდით წაკითხვა]
`App`-ში გამოძახებული `useContext` ვერ ხედავს provider-ს, რომელსაც თავად `App` აბრუნებს. ის მხოლოდ **ზემოთ** იყურება.
:::

:::mistake[ყველაფერი ერთ კონტექსტში]
თუ თემა და საძიებო ველის ტექსტი ერთ ობიექტშია, ყოველი კლავიში ყველა ღილაკს თავიდან არენდერებს. გააცალკევე ის, რაც სხვადასხვა დროს იცვლება.
:::

## პრაქტიკა {#practice}

::exercise{slug="react-cart-reducer"}

::exercise{slug="react-predict-context"}

::exercise{slug="react-fix-language"}

::exercise{slug="react-complete-context"}

::exercise{slug="react-where-state"}

::exercise{slug="react-messages"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
