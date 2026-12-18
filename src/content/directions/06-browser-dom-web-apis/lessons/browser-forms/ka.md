---
title: ფორმები JavaScript-ით
summary: HTML-ს ფორმის ჩვენება და შემოწმება შეუძლია, JavaScript კი მას მოსახერხებელს ხდის. ამ გაკვეთილში ნახავ, როგორ წაიკითხო მონაცემები FormData-თი, აჩვენო სასარგებლო შეტყობინება სწორ ადგილას და გააგზავნო ფორმა ისე, რომ არაფერი დაიკარგოს.
objectives:
  - ფორმის ყველა მონაცემის წაკითხვა FormData-თი
  - ტექსტების გარდაქმნა საჭირო ტიპებად
  - გასაგები შეცდომების ჩვენება ველების გვერდით
  - ფორმის გაგზავნა გვერდის ჩატვირთვის გარეშე და ორმაგი გაგზავნის თავიდან აცილება
---

## რატომ დაგვჭირდა JavaScript {#why}

უბრალო HTML ფორმა მუშაობს. მაგრამ ის გვერდს თავიდან ტვირთავს, მისი შეტყობინებები ყველა ბრაუზერში სხვადასხვანაირია და ვერ ამოწმებს, ემთხვევა თუ არა ორი პაროლი ერთმანეთს. ცოტაოდენი JavaScript-ით გვერდი ადგილზე რჩება, შეტყობინებები ნათელია და არავის უწევს რამის ორჯერ აკრეფა. ხელოვნება ისაა, რომ ბრაუზერის შესაძლებლობებს დაუმატო და თავიდან არ ააწყო.

:::beginner
წარმოიდგინე ადამიანი სარკმელთან. ფურცელს აწვდი. ის დახედავს და, თუ რამე აკლია, ადგილზე მიგითითებს და გეტყვის, რა სჭირდება. ფურცელს არ აგდებს.

შენი პროგრამაც ასე უნდა იქცეოდეს, ოთხ ნაბიჯად:

1. შეაჩერე ბრაუზერი, რომ გვერდი თავიდან არ ჩატვირთოს.
2. წაიკითხე მონაცემები.
3. შეამოწმე.
4. ან აჩვენე, რა აკლია, ან გააგზავნე.

```js
form.addEventListener("submit", (event) => {
  event.preventDefault();

  const data = new FormData(form);
  const email = data.get("email");

  if (email === "") {
    showError("Please enter your email address.");
    return;
  }
  send(data);
});
```

`FormData` აგროვებს ყველა ველს, რომელსაც `name` აქვს. თითოეულის ცალ-ცალკე ძებნა არ გჭირდება.
:::

:::deep

## ბრაუზერის შემოწმებები JavaScript-ში {#constraint-validation}

თითოეულ ველს აქვს `validity` ობიექტი, ისეთი property-ებით, როგორიცაა `valueMissing`, `typeMismatch`, `tooShort`, `patternMismatch` და `rangeOverflow`. `form.noValidate = true` ჩაშენებულ შეტყობინებებს თიშავს, შემოწმებები კი მუშაობას აგრძელებს. ასე წესებს HTML-ში ტოვებ და მხოლოდ ტექსტებს წერ თავად:

```js
function messageFor(input) {
  const { validity } = input;
  if (validity.valueMissing) return "Please fill in this field.";
  if (validity.typeMismatch) return "This does not look like an email address.";
  if (validity.tooShort) return `At least ${input.minLength} characters, please.`;
  return "";
}
```

`setCustomValidity("text")` ველს შენი საკუთარი მიზეზით მონიშნავს არასწორად, ცარიელი ტექსტი კი ნიშანს ხსნის. მეორე ნაწილი არ დაგავიწყდეს, თორემ ფორმა ვეღარასდროს გაიგზავნება.

## submit და requestSubmit {#request-submit}

`form.submit()` მაშინვე აგზავნის, შემოწმებისა და `submit` event-ის **გარეშე**. `form.requestSubmit()` ღილაკზე დაჭერასავით იქცევა. თითქმის ყოველთვის მეორე გინდა.

## ორი სახის event {#input-change}

`input` ყოველ ცვლილებაზე ეშვება, მაშინაც, როცა რამე ჩასვეს ან უკარნახეს. `change` მხოლოდ მაშინ, როცა ველს ტოვებენ ან ვარიანტს ირჩევენ. `keydown` მნიშვნელობაზე თვალის სადევნებლად არ გამოდგება, რადგან მაუსით ჩასმას ვერ ამჩნევს.

## შეცდომა ყველასთვის {#accessible-errors}

დააკავშირე შეტყობინება თავის ველთან `aria-describedby`-ით და ველი მონიშნე `aria-invalid="true"`-ით. წარუმატებელი მცდელობის შემდეგ ფოკუსი პირველ არასწორ ველზე გადაიტანე. ამ დროს screen reader სახელსაც წაიკითხავს და შეცდომასაც.
:::

## მონაცემების წაკითხვა {#form-data}

`FormData` სახელისა და მნიშვნელობის ჩანაწერებთან მუშაობს. გვერდის გარეშეც შეგიძლია სცადო:

```js title="read.js" runnable
const data = new FormData(); // in the browser: new FormData(form)
data.append("name", "Nino");
data.append("guests", "3");
data.append("extra", "tea");
data.append("extra", "cake");

console.log(data.get("name")); // Nino
console.log(typeof data.get("guests")); // string
console.log(data.getAll("extra").join(", ")); // tea, cake
console.log(data.get("phone")); // null
```

| გამოძახება         | შედეგი                                                             |
| ------------------ | ------------------------------------------------------------------ |
| `get(name)`        | პირველი მნიშვნელობა ან `null`, თუ ასეთი ჩანაწერი არ არის           |
| `getAll(name)`     | ყველა მნიშვნელობა, მნიშვნელოვანია checkbox-ებისთვის                |
| `has(name)`        | არის თუ არა ჩანაწერი, უხდება ერთ checkbox-ს                        |
| `Object.fromEntries(data)` | უბრალო ობიექტი, მაგრამ თითო სახელზე მხოლოდ **ბოლო** მნიშვნელობა |

ყველა მნიშვნელობა ტექსტია, ან ფაილი. თუ გამოთვლა გინდა, ჯერ უნდა გარდაქმნა:

```js title="convert.js" runnable
const entries = { guests: "3", newsletter: "on", note: "  window seat " };

const booking = {
  guests: Number(entries.guests),
  newsletter: entries.newsletter === "on",
  note: entries.note.trim(),
};

console.log(booking.guests + 1); // 4
console.log(booking.newsletter); // true
console.log(booking.note); // window seat
```

## როდის ვუთხრათ შეცდომაზე {#timing}

| მომენტი                      | შედეგი                                                        |
| ---------------------------- | ------------------------------------------------------------- |
| პირველივე კლავიშზე           | გამაღიზიანებელია: "არასწორი ელფოსტა" პირველი ასოს შემდეგ      |
| ველის დატოვებისას            | კარგია ცალკეული წესებისთვის                                   |
| გაგზავნისას                  | ყოველთვის აუცილებელია                                         |
| შეცდომის შემდეგ, ყოველ ცვლილებაზე | კარგია: შეტყობინება ქრება, როგორც კი ჩანაწერი გასწორდება |

CSS-ში `:user-invalid` გვეხმარება. ის მხოლოდ მაშინ მოქმედებს, როცა ადამიანმა ველზე უკვე იმუშავა, `:invalid`-ისგან განსხვავებით, რომელიც თავიდანვე მოქმედებს.

კარგი შეტყობინება ამბობს, რა უნდა გააკეთო: "პაროლს მინიმუმ 10 სიმბოლო სჭირდება" და არა "არასწორი მონაცემი".

## გაგზავნა თავიდან ჩატვირთვის გარეშე {#sending}

```js title="send.js"
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector("[type=submit]");

  button.disabled = true;
  try {
    const response = await fetch(form.action, { method: "POST", body: new FormData(form) });
    if (!response.ok) throw new Error(`Status ${response.status}`);
    showSuccess();
  } catch {
    showError("Sending failed. Your entries are still here, please try again.");
  } finally {
    button.disabled = false;
  }
});
```

განსხვავებას სამი დეტალი ქმნის. გაგზავნისას ღილაკი გათიშულია, რომ ორმაგმა დაჭერამ ორი შეკვეთა არ შექმნას. `finally` მას ნებისმიერ შემთხვევაში ისევ რთავს. შეცდომის დროს კი შევსებული მონაცემები რჩება.

## ხშირი შეცდომები {#mistakes}

:::mistake[ტექსტებით გამოთვლა]
`data.get("guests") + 1` იძლევა `"31"`-ს. ჯერ `Number(...)`-ით გარდაქმენი.
:::

:::mistake[ღილაკზე click-ის მოსმენა]
ამ დროს დაწკაპუნება მუშაობს, Enter კი გვერდს თავიდან ტვირთავს. მოუსმინე `submit`-ს ფორმაზე.
:::

:::mistake[ფორმის დაცარიელება შეცდომის შემდეგ]
ყველაფერს თავიდან არავინ აკრეფს. დააცარიელე მხოლოდ წარმატების შემდეგ, `form.reset()`-ით.
:::

:::mistake[Checkbox-ების დავიწყება]
მოუნიშნავი checkbox საერთოდ არაფერს აგზავნის. ამ დროს `get` აბრუნებს `null`-ს და არა `false`-ს. შეამოწმე `has`-ით.
:::

## პრაქტიკა {#practice}

::exercise{slug="browser-forms-read-values"}

::exercise{slug="browser-forms-predict-types"}

::exercise{slug="browser-forms-fix-total"}

::exercise{slug="browser-forms-complete-handler"}

::exercise{slug="browser-forms-good-behaviour"}

::exercise{slug="browser-forms-validate"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
