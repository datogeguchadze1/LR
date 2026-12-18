---
title: Buffer-ები და Stream-ები
summary: ფაილები, სურათები და ქსელის მონაცემები ბაიტებისგან შედგება და ხშირად იმაზე მეტია, ვიდრე მეხსიერებაში ეტევა. Buffer ბაიტებს ინახავს, stream კი მათ ნაწილ-ნაწილ ატარებს. ამ გაკვეთილში ნახავ, როგორ მუშაობს ორივე და როგორ დაამუშავო ნებისმიერი ზომის ფაილი პატარა პროგრამით.
objectives:
  - ტექსტსა და ბაიტებს შორის განსხვავების ახსნა
  - მონაცემების წაკითხვა და გარდაქმნა Buffer-ით
  - დიდი ფაილების დამუშავება stream-ებითა და pipeline-ით
  - backpressure-ის აღწერა და იმის ახსნა, როგორ იცავს ის მეხსიერებას
---

## რატომ არ ვტვირთავთ ყველაფერს ერთად {#why}

სერვერი 2 GB-იან ვიდეოს გასცემს. `readFile`-ით ის ჯერ მთელ ფაილს მეხსიერებაში ტვირთავს და შემდეგ აგზავნის. ათი მაყურებლის შემთხვევაში ეს 20 GB-ია და პროცესი ვარდება. Stream-ით კი თითო მაყურებელზე ნებისმიერ მომენტში მხოლოდ დაახლოებით 64 KB უჭირავს. იგივე ეხება დიდი ცხრილის იმპორტსა და სარეზერვო ასლის შეკუმშვას. სწორედ stream-ების წყალობით უმკლავდება პატარა სერვერი დიდ მონაცემებს.

:::beginner
აუზის ავსების ორი გზა არსებობს:

- მთელი წყალი ერთ გიგანტურ ვედროში მოიტანო. ამას უზარმაზარი ამწე დასჭირდებოდა.
- შლანგი მიაერთო. მასში ნებისმიერ მომენტში ცოტა წყალია, აუზი კი მაინც ივსება.

**Stream** შლანგია. **Buffer** კი ის პატარა პორცია, რომელიც ამჟამად მასშია.

```js title="copy.js"
import { createReadStream, createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";

await pipeline(
  createReadStream("video.mp4"), // where the water comes from
  createWriteStream("copy.mp4"), // where it flows to
);

console.log("done");
```

`pipeline` შლანგებს აერთებს, ელოდება, სანამ ყველაფერი გაივლის, და გვატყობინებს, თუ სადმე ჟონავს.
:::

:::deep

## Backpressure {#backpressure}

სწრაფი დისკი წამში 2 GB-ს კითხულობს, ტელეფონი კი წამში 2 MB-ს იღებს. წაკითხვას რომ არაფერი ანელებდეს, სხვაობა მეხსიერებაში დაგროვდებოდა. ამიტომ ყოველ stream-ს ზღვარი აქვს, `highWaterMark`. მისი გადაჭარბებისას `write()` აბრუნებს `false`-ს და წყარომ უნდა შეისვენოს, სანამ `drain` event მოვა. `pipeline` და `for await` ამას ავტომატურად აკეთებს. ვინც `write()`-ს ციკლში იძახებს, თავად უნდა იზრუნოს:

```js
for (const row of rows) {
  if (!output.write(row)) await once(output, "drain");
}
```

## რატომ pipeline და არა pipe {#pipe}

`source.pipe(target)` შეცდომებს არ გადასცემს. თუ წყარო გაწყდა, მიმღები ღია რჩება და ფაილი ან კავშირი არასდროს თავისუფლდება. `pipeline` შეცდომისას ყველაფერს ხურავს და promise-ს უარყოფს.

## შუაზე გაჭრილი სიმბოლოები {#multi-byte}

UTF-8-ში ქართულ ასოს სამი ბაიტი სჭირდება. ორ ნაწილს შორის საზღვარი შეიძლება მის შუაში მოხვდეს. ვინც თითოეულ ნაწილს ცალ-ცალკე შიფრავს, ასოს ნაცვლად შემცვლელ სიმბოლოებს იღებს. `TextDecoder` პარამეტრით `{ stream: true }` დაუსრულებელ ნარჩენს მომდევნო ნაწილამდე ინახავს:

```js runnable
const bytes = new TextEncoder().encode("ჩაი");
const first = bytes.slice(0, 4); // one letter and a third of the next
const second = bytes.slice(4);

const decoder = new TextDecoder();
const text = decoder.decode(first, { stream: true }) + decoder.decode(second);

console.log(bytes.length); // 9
console.log(text === "ჩაი"); // true
```

## ორი სახის stream {#web-streams}

Node.js-ის stream-ების გარდა არსებობს **web stream**-ები (`ReadableStream`), რომლებსაც `fetch` იყენებს. ერთიდან მეორეში `Readable.fromWeb()` და `Readable.toWeb()` გადაჰყავს.
:::

## ბაიტები და ტექსტი {#bytes}

ბაიტი რიცხვია 0-დან 255-მდე. ფაილში მხოლოდ ასეთი რიცხვებია. რას ნიშნავს ისინი, ამას **კოდირება** (encoding) ამბობს. UTF-8-ში `A` რიცხვი 65-ია, ერთი ქართული ასო კი სამი რიცხვისგან შედგება.

JavaScript-ში ბაიტებს `Uint8Array` ინახავს. Node.js-ის `Buffer` არის `Uint8Array` დამატებითი მეთოდებით:

```js title="buffer.js"
const data = Buffer.from("Tea");

console.log(data); // <Buffer 54 65 61>
console.log(data.length); // 3
console.log(data.toString("utf8")); // Tea
console.log(data.toString("base64")); // VGVh
console.log(data.toString("hex")); // 546561
```

ტექსტის სიგრძე და მისი ბაიტების რაოდენობა ორი სხვადასხვა რამეა:

```js title="length.js" runnable
const encoder = new TextEncoder();

console.log("Tea".length, encoder.encode("Tea").length); // 3 3
console.log("ჩაი".length, encoder.encode("ჩაი").length); // 3 9
```

ეს მნიშვნელოვანია `Content-Length`-ისთვის ან ატვირთვის ზომის შეზღუდვისას. გამოიყენე `Buffer.byteLength(text)`.

**Base64** ბაიტებს 64 უწყინარი სიმბოლოთი წერს, რომ ტექსტად გაიგზავნოს. შედეგი მესამედით დიდია. ეს დაშიფვრა **არ არის**. მისი უკან გარდაქმნა ნებისმიერს შეუძლია.

## ოთხი სახის stream {#kinds}

| სახე        | ამოცანა                            | მაგალითები                                            |
| ----------- | ---------------------------------- | ----------------------------------------------------- |
| `Readable`  | მონაცემს გასცემს                   | `createReadStream`, მოთხოვნის ტანი                    |
| `Writable`  | მონაცემს იღებს                     | `createWriteStream`, სერვერის პასუხი                  |
| `Transform` | იღებს, ცვლის და გადასცემს          | `createGzip`, დაშიფვრა                                |
| `Duplex`    | დამოუკიდებლად კითხულობს და წერს    | ქსელური კავშირი                                       |

მათი კუბიკებივით აწყობა შეიძლება:

```js title="compress.js"
import { createGzip } from "node:zlib";

await pipeline(createReadStream("log.txt"), createGzip(), createWriteStream("log.txt.gz"));
```

## ნაწილ-ნაწილ დამუშავება {#processing}

ყოველი წასაკითხი stream არის async iterable. ეს ასინქრონული იტერაციის გაკვეთილიდან უკვე იცი:

```js title="count.js"
let bytes = 0;
for await (const chunk of createReadStream("huge.csv")) {
  bytes += chunk.length;
}
console.log(bytes);
```

ტექსტური ფაილებისთვის არსებობს `readline`, რომელიც სრულ ხაზებს გასცემს:

```js title="lines.js"
import { createInterface } from "node:readline";

const lines = createInterface({ input: createReadStream("huge.csv"), crlfDelay: Infinity });
for await (const line of lines) {
  if (line.includes("error")) console.log(line);
}
```

`pipeline`-ში საკუთარი ნაბიჯი უბრალოდ async generator-ია:

```js title="upper.js"
await pipeline(
  createReadStream("in.txt", "utf8"),
  async function* (source) {
    for await (const chunk of source) yield chunk.toUpperCase();
  },
  createWriteStream("out.txt"),
);
```

## როდის ღირს? {#when}

| სიტუაცია                                        | არჩევანი                   |
| ----------------------------------------------- | -------------------------- |
| კონფიგურაცია, რამდენიმე ასეული KB               | `readFile`                 |
| უცნობი ან დიდი ზომა, ატვირთვა, ჩამოტვირთვა      | Stream                     |
| ყველაფერი ერთდროულად გჭირდება, მაგალითად დასახარისხებლად | ყველაფერი მეხსიერებაში ან მონაცემთა ბაზა |

## ხშირი შეცდომები {#mistakes}

:::mistake[ნაწილების ტექსტად შეერთება]
`text += chunk` კოდირების მითითების გარეშე საზღვრებთან ასოებს აფუჭებს. stream-ს მიუთითე `"utf8"` ან შეაგროვე buffer-ები და `Buffer.concat`-ით შეაერთე.
:::

:::mistake[ერთი ნაწილის ერთ ხაზად ჩათვლა]
ნაწილები ზომის მიხედვით იჭრება. გამოიყენე `readline` ან ნარჩენი მომდევნო ნაწილამდე შეინახე.
:::

:::mistake[pipe შეცდომების დამუშავების გარეშე]
წყაროს შეცდომა დანარჩენს ჩამოკიდებულს ტოვებს. გამოიყენე `pipeline`.
:::

:::mistake[Stream-ის მთლიანად შეგროვება]
ვინც ჯერ ყველა ნაწილს მასივში ყრის, `readFile`-თან შედარებით ვერაფერს იგებს. თითოეული ნაწილი მაშინვე დაამუშავე.
:::

## პრაქტიკა {#practice}

::exercise{slug="streams-hex"}

::exercise{slug="streams-predict-bytes"}

::exercise{slug="streams-fix-letters"}

::exercise{slug="streams-complete-pipeline"}

::exercise{slug="streams-when"}

::exercise{slug="streams-csv-transform"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
