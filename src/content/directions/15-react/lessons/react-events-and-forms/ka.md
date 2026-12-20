---
title: მოვლენები და ფორმები
summary: დაჭერებით, კლავიშებითა და ტექსტებით ადამიანები შენს გვერდს ესაუბრებიან. ამ გაკვეთილში ნახავ, როგორ დაამუშავო მოვლენები React-ში, როგორ დარჩეს ველი და state ერთნაირი, როგორ შეამოწმო შეყვანილი და როგორ გააგზავნო ფორმა გვერდის თავიდან ჩატვირთვის გარეშე.
objectives:
  - დამმუშავებლების სწორად გადაცემა და მოვლენის ობიექტის გამოყენება
  - ტექსტური ველების, მოსანიშნი ველებისა და ჩამოსაშლელი სიების მართვა state-ით
  - შეყვანილის შემოწმება და სასარგებლო შეტყობინებების ჩვენება
  - არჩევანი კონტროლირებად ველებსა და FormData-ს შორის
---

## გვერდი გისმენს {#why}

ფორმა მარტივი ჩანს, მაგრამ მასში ბევრი რამ ხდება: ღილაკი ჩაკეტილი უნდა იყოს, სანამ ყველაფერი შევსებული არ არის, არასწორ ველთან შეტყობინება უნდა გამოჩნდეს, მთვლელმა უნდა აჩვენოს, რამდენი სიმბოლო დარჩა. DOM-ით ყველა მნიშვნელობას ველებიდან შეაგროვებდი და შედეგებს ხელით გაანაწილებდი. React-ში აკრეფილი **state-ში** დევს, დანარჩენი კი მისგან ითვლება, როგორც უკვე იცი.

:::beginner
წარმოიდგინე მიმტანი ბლოკნოტით. რასაც უკვეთავ, მაშინვე იწერება. ვისაც აინტერესებს, რა მიაქვთ მეხუთე მაგიდასთან, **ბლოკნოტში** იხედება და სტუმრებს თავიდან არ ეკითხება. React-ის ფორმაში ბლოკნოტი state-ია: ყოველი კლავიში იწერება, ველი კი იმას აჩვენებს, რაც ბლოკნოტში წერია.

```jsx title="greeting.jsx" runnable
import { useState } from "react";

function App() {
  const [name, setName] = useState("");

  return (
    <>
      <label>
        Your name: <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <p>Hello, {name || "stranger"}!</p>
    </>
  );
}
```

აკრიფე რამე. აქ ორი რამ ერთად მუშაობს:

1. `value={name}`: ველი state-ს აჩვენებს.
2. `onChange={...}`: ყოველი ცვლილებისას ახალი ტექსტი state-ში მიდის. `event.target` ველია, `event.target.value` კი მისი ტექსტი.

ასეთ ველს **კონტროლირებადი** ჰქვია, რადგან state წყვეტს, რა წერია მასში.
:::

:::deep

## სინთეზური მოვლენები {#under-the-hood}

React ყოველ ღილაკს ცალკე დამმუშავებელს არ აბამს. ის დამმუშავებლებს ერთხელ, აპლიკაციის **ფესვთან** არეგისტრირებს და თავად არკვევს, რომელ კომპონენტებს ეხება მოვლენა. შენი დამმუშავებელი `SyntheticEvent`-ს იღებს, რომელიც ბრაუზერის მოვლენასავით იქცევა. ორიგინალს `event.nativeEvent`-ში იპოვი.

ერთი სახელი შეცდომაში შეგიყვანს: `onChange` DOM-ის `input` მოვლენას შეესაბამება და არა `change`-ს. ის ყოველ კლავიშზე ირთვება და არა მხოლოდ ველიდან გასვლისას.

## Action-ები {#actions}

React 19-დან ფორმას `action`-ად ფუნქცია შეიძლება გადასცე. React მას `FormData` ობიექტით იძახებს, გვერდს თავიდან ჩატვირთვის საშუალებას არ აძლევს და წარმატების შემდეგ არაკონტროლირებად ველებს ასუფთავებს. `useActionState` ამას შედეგსა და ლოდინის დროს უმატებს:

```jsx title="action.jsx" runnable
import { useActionState } from "react";

async function subscribe(previous, formData) {
  await new Promise((resolve) => setTimeout(resolve, 800)); // the network
  const email = formData.get("email");
  return email.endsWith("@example.com") ? `Welcome, ${email}` : "Only example.com is allowed";
}

function App() {
  const [message, action, isPending] = useActionState(subscribe, "");

  return (
    <form action={action}>
      <input name="email" type="email" aria-label="Email" required />
      <button disabled={isPending}>{isPending ? "Sending..." : "Subscribe"}</button>
      <p role="status">{message}</p>
    </form>
  );
}
```

Next.js-ში ასეთი ფუნქცია სერვერზეც კი შეიძლება სრულდებოდეს. იქ მას კიდევ შეხვდები.
:::

## დამმუშავებლების გადაცემა {#handlers}

დამმუშავებელი ფუნქციაა, რომელსაც **გადასცემ** და არ იძახებ:

| კოდი                            | რა ხდება                                          |
| ------------------------------- | ------------------------------------------------- |
| `onClick={save}`                | `save` დაჭერისას სრულდება                         |
| `onClick={() => save(task.id)}` | `save` დაჭერისას სრულდება, არგუმენტით             |
| `onClick={save()}`              | `save` მაშინვე, რენდერისას სრულდება. შეცდომაა!    |

მოვლენები შიგნიდან ზემოთ მოძრაობს, ზუსტად როგორც DOM-ში. `event.stopPropagation()`-ით მათ აჩერებ, `event.preventDefault()`-ით კი იმას უშლი ხელს, რასაც ბრაუზერი თავისით გააკეთებდა:

```jsx title="bubbling.jsx" runnable
function App() {
  return (
    <div onClick={() => console.log("card")} style={{ border: "1px solid gray", padding: 12 }}>
      <button onClick={() => console.log("like")}>Like</button>{" "}
      <button
        onClick={(event) => {
          event.stopPropagation();
          console.log("delete");
        }}
      >
        Delete
      </button>
    </div>
  );
}
```

`Like` ბარათამდეც აღწევს, `Delete` კი არა.

## ყველა სახის ველი {#fields}

ყოველი სახის ველს თავისი მნიშვნელობის თვისება აქვს. მოსანიშნ ველს ეს `checked` აქვს და არა `value`:

```jsx title="fields.jsx" runnable
import { useState } from "react";

function App() {
  const [order, setOrder] = useState({ drink: "tea", note: "", takeaway: false });

  function change(event) {
    const { name, type, value, checked } = event.target;
    setOrder({ ...order, [name]: type === "checkbox" ? checked : value });
  }

  return (
    <form>
      <p>
        <label>
          Drink:{" "}
          <select name="drink" value={order.drink} onChange={change}>
            <option value="tea">Tea</option>
            <option value="coffee">Coffee</option>
          </select>
        </label>
      </p>
      <p>
        <label>
          Note: <textarea name="note" value={order.note} onChange={change} />
        </label>
      </p>
      <p>
        <label>
          <input name="takeaway" type="checkbox" checked={order.takeaway} onChange={change} /> To take away
        </label>
      </p>
      <p>{JSON.stringify(order)}</p>
    </form>
  );
}
```

ყველა ველს ერთი დამმუშავებელი ჰყოფნის, რადგან თითოეულს თავისი `name` აქვს. კვადრატულ ფრჩხილებში ჩასმული `[name]` გასაღებად ცვლადის **შიგთავსს** იყენებს.

`event.target.value` ყოველთვის **ტექსტია**, `type="number"`-ის დროსაც. თუ გამოთვლა გინდა, `Number(...)`-ით გარდაქმენი.

## გაგზავნა და შემოწმება {#submit}

დამმუშავებელი **ფორმაზე** დააყენე და არა ღილაკზე. მაშინ ის Enter კლავიშითაც იმუშავებს:

```jsx title="submit.jsx" runnable
import { useState } from "react";

function App() {
  const [email, setEmail] = useState("");
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);

  const error = email.includes("@") ? "" : "Please enter an email address with @.";

  function submit(event) {
    event.preventDefault();
    setTried(true);
    if (!error) setSent(true);
  }

  if (sent) return <p role="status">Thank you! We will write to {email}.</p>;

  return (
    <form onSubmit={submit} noValidate>
      <label>
        Email:{" "}
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={tried && error !== ""}
        />
      </label>{" "}
      <button>Send</button>
      {tried && error && <p role="alert">{error}</p>}
    </form>
  );
}
```

სამი დეტალი:

- `event.preventDefault()`-ის გარეშე ბრაუზერი გვერდს თავიდან ტვირთავს და state-ში ყველაფერი იკარგება.
- `error` **გამოითვლება** და არ ინახება. ის ყოველთვის სწორია, რაც უნდა მოუვიდეს `email`-ს.
- შეტყობინება მხოლოდ პირველი მცდელობის შემდეგ ჩნდება. არავის სიამოვნებს შენიშვნა, სანამ ჯერ კიდევ კრეფს.

`role="alert"`-ის გამო ეკრანის წამკითხველი შეტყობინებას ხმამაღლა კითხულობს. და როგორც ყოველთვის: ბრაუზერში შემოწმება მომხმარებლისთვის გაწეული სამსახურია. სერვერმა ყველაფერი თავიდან უნდა შეამოწმოს.

## კონტროლირებადი თუ არა? {#uncontrolled}

ყოველ ველს state არ სჭირდება. თუ მნიშვნელობები მხოლოდ გაგზავნისას გაინტერესებს, ბრაუზერს მიანდე და `FormData`-თი წაიკითხე:

```jsx title="form-data.jsx" runnable
import { useState } from "react";

function App() {
  const [guests, setGuests] = useState([]);

  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setGuests([...guests, data.get("guest")]);
    event.currentTarget.reset();
  }

  return (
    <form onSubmit={submit}>
      <input name="guest" aria-label="Guest" required /> <button>Invite</button>
      <p>Guests: {guests.join(", ") || "none yet"}</p>
    </form>
  );
}
```

| კონტროლირებადი                                   | არაკონტროლირებადი                          |
| ------------------------------------------------ | ------------------------------------------ |
| `value` და `onChange`                            | `name` და, შესაძლოა, `defaultValue`        |
| კრეფის დროსვე რეაგირებ                           | მნიშვნელობები მხოლოდ ბოლოს გჭირდება        |
| ძებნა, სიმბოლოების მთვლელი, დამოკიდებული ველები  | მარტივი ფორმები ბევრი ველით                |

ნუ აურევ ერთმანეთში: ერთ ველს ან `value` აქვს, ან `defaultValue`.

## ხშირი შეცდომები {#mistakes}

:::mistake[value onChange-ის გარეშე]
მაშინ ველი სულ ერთსა და იმავე state-ს აჩვენებს და კრეფა შეუძლებელია. React ამაზე კონსოლში გაფრთხილებს.
:::

:::mistake[undefined საწყის მნიშვნელობად]
`useState()` და `value={name}` ერთად არაკონტროლირებადი ველით იწყება, რომელიც პირველივე კლავიშზე კონტროლირებადი ხდება. React გაფრთხილებს. დაიწყე `""`-ით.
:::

:::mistake[ღილაკები, რომლებიც შემთხვევით აგზავნის]
ფორმის შიგნით ყოველი `<button>` გაგზავნის ღილაკია. თუ სხვა რამე უნდა გააკეთოს, დაწერე `type="button"`.
:::

:::mistake[ველები წარწერის გარეშე]
`placeholder` კრეფისას ქრება და წარწერა არ არის. გამოიყენე `<label>`: ის ეკრანის წამკითხველს სჭირდება, მასზე დაჭერა კი ველს ირჩევს.
:::

## პრაქტიკა {#practice}

ტესტები ადამიანივით კრეფს და აჭერს, ველებს კი წარწერით პოულობს.

::exercise{slug="react-signup-form"}

::exercise{slug="react-predict-bubbling"}

::exercise{slug="react-fix-search"}

::exercise{slug="react-complete-form"}

::exercise{slug="react-field-facts"}

::exercise{slug="react-todo-app"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
