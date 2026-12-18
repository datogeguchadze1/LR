---
title: პროცესი და კონფიგურაცია
summary: ერთი და იგივე პროგრამა შენს ლეპტოპზეც უნდა მუშაობდეს, ტესტშიც და სერვერზეც, სხვადასხვა მისამართითა და საიდუმლოთი. ამ გაკვეთილში ნახავ გარემოს ცვლადებს, არგუმენტებსა და exit კოდებს და როგორ სრულდება სერვერი ისე, რომ არავინ დარჩეს მოთხოვნის შუაში.
objectives:
  - პარამეტრების წაკითხვა გარემოს ცვლადებიდან და მათი შემოწმება
  - ბრძანების ხაზის არგუმენტების დამუშავება
  - exit კოდებისა და output-ის არხების სწორად გამოყენება
  - პროგრამის სუფთად დასრულება
---

## რატომ არ არის კონფიგურაციის ადგილი კოდში {#why}

შენს კომპიუტერზე მონაცემთა ბაზას `localhost` ჰქვია, სერვერზე კი სხვა რამე. თუ მისამართი კოდშია, პროგრამა თითოეული ადგილისთვის უნდა შეცვალო და ადრე თუ გვიან სატესტო ბაზა production-ში აღმოჩნდება. კიდევ უარესი: თუ პაროლი კოდშია, მას ყველა ხედავს, ვისაც repository-სთან წვდომა აქვს. გამოსავალი მარტივია: პროგრამა ყველგან ერთი და იგივე რჩება, განსხვავებები კი გარედან მოდის.

:::beginner
წარმოიდგინე მზარეული, რომელიც სხვადასხვა რესტორანში მუშაობს. მისი ოსტატობა იგივე რჩება. მაგრამ თითოეულ სამზარეულოში კარზე ფურცელი კიდია: "მეორე ღუმელი გაფუჭებულია, დღეს 40 სტუმარია". მზარეული ფურცელს კითხულობს და ერგება.

ეს ფურცელი **გარემოა** (environment). ის სახელებისა და ტექსტებისგან შედგება და Node.js მას `process.env`-ში აჩვენებს:

```js title="server.js"
const port = Number(process.env.PORT ?? 3000);
console.log(`Listening on port ${port}`);
```

ფურცელს პროგრამის გაშვებისას წერ ან ფაილში ათავსებ:

```text title=".env"
PORT=8080
DATABASE_URL=postgres://localhost/tea
```

```bash
node --env-file=.env server.js
```

ფაილი `.env` ჩვეულებრივ საიდუმლოებს შეიცავს. ამიტომ მისი ადგილი `.gitignore`-შია და არასდროს Git-ში. რომ სხვებმა იცოდნენ, რა არის საჭირო, Git-ში ჩადე `.env.example` გამოგონილი მნიშვნელობებით.
:::

:::deep

## რა ემართება შეცდომას, რომელსაც არავინ იჭერს {#uncaught}

დაუჭერელი შეცდომა ან უარყოფილი promise `catch`-ის გარეშე პროცესს კოდით 1 ასრულებს. ეს სწორია. ამის შემდეგ პროგრამის მდგომარეობა უცნობია. `process.on("uncaughtException", ...)` იმისთვისაა, რომ ბოლო შეტყობინება ჩაწერო და **არა** იმისთვის, რომ გააგრძელო. პროგრამა თავიდან ზედამხედველმა გაუშვას, მაგალითად Docker-მა, systemd-მ ან Kubernetes-მა.

## exit თუ exitCode {#exit}

`process.exit()` მაშინვე ასრულებს. ჯერ ჩაუწერელი output შეიძლება დაიკარგოს. უკეთესია, დააყენო `process.exitCode = 1` და პროგრამა თავისით დასრულდეს. Node.js სრულდება, როგორც კი ღია კავშირი, ტაიმერი ან დავალება აღარ რჩება. თუ არ სრულდება, რაღაც ჯერ კიდევ ღიაა.

## შვილობილი პროცესები {#child}

`node:child_process`-ით სხვა პროგრამებს უშვებ. გამოიყენე `execFile` ან `spawn` არგუმენტების სიით. `exec` ტექსტს shell-ს გადასცემს და თუ მასში მომხმარებლის შეყვანილი `; rm -rf /` წერია, ისიც შესრულდება:

```js
execFile("convert", [userFile, "out.png"]); // safe: one argument remains one argument
exec(`convert ${userFile} out.png`); // dangerous
```
:::

## გარემოს ცვლადები {#env}

სამი თვისება ხშირად ავიწყდებათ:

1. **ყველაფერი ტექსტია.** `PORT=3000` მოდის როგორც `"3000"`, `DEBUG=false` კი როგორც `"false"`, რაც პირობაში ჭეშმარიტად ითვლება.
2. **რაც აკლია, `undefined`-ია** და ამას არავინ გვატყობინებს.
3. **ბეჭდვის შეცდომა შეუმჩნეველია.** `process.env.DATABSE_URL` უბრალოდ `undefined`-ია.

ამიტომ ყველა პარამეტრი **ერთხელ**, დასაწყისში წაიკითხე და შეამოწმე:

```js title="config.js" runnable
function readConfig(env) {
  const errors = [];

  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) errors.push("PORT is not a valid port");
  if (!env.DATABASE_URL) errors.push("DATABASE_URL is missing");

  if (errors.length > 0) throw new Error(errors.join("; "));
  return { port, databaseUrl: env.DATABASE_URL, debug: env.DEBUG === "true" };
}

console.log(readConfig({ DATABASE_URL: "postgres://db" }).port); // 3000

try {
  readConfig({ PORT: "abc" });
} catch (error) {
  console.log(error.message); // PORT is not a valid port; DATABASE_URL is missing
}
```

თუ რამე აკლია, პროგრამა საერთოდ არ ეშვება და ნათელ შეტყობინებას გვაძლევს. ეს ბევრად სჯობს იდუმალ შეცდომას ღამის სამ საათზე. პროგრამის დანარჩენი ნაწილი მხოლოდ შემოწმებულ ობიექტს იყენებს და არასდროს `process.env`-ს.

## არგუმენტები {#arguments}

რაც ფაილის სახელის შემდეგ დგას, `process.argv`-ში ხვდება, მესამე ელემენტიდან დაწყებული:

```bash
node import.js data.csv --limit 10 --dry-run
```

```js title="import.js"
import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    limit: { type: "string", default: "100" },
    "dry-run": { type: "boolean", default: false },
  },
});

console.log(positionals[0], Number(values.limit), values["dry-run"]); // data.csv 10 true
```

| რას უხდება                  | გარემოს ცვლადი                       | არგუმენტი                        |
| --------------------------- | ------------------------------------ | -------------------------------- |
| საიდუმლოს                   | კი                                   | არა, სხვა მომხმარებლები ხედავენ  |
| ადგილზე დამოკიდებულს        | კი                                   |                                  |
| ყოველ გაშვებაზე განსხვავებულს |                                    | კი                               |

## Exit კოდები და output {#exit-codes}

დასრულებისას პროგრამა რიცხვს ტოვებს. **0** წარმატებას ნიშნავს, ყველაფერი დანარჩენი კი შეცდომას. სკრიპტები და ავტომატური ტესტები მხოლოდ ამ რიცხვს ეყრდნობა და არა შენს შეტყობინებას.

```js
if (failed > 0) {
  console.error(`${failed} rows could not be imported`);
  process.exitCode = 1;
}
```

Output-ის ორი არხი არსებობს. `console.log` **stdout**-ში წერს, შედეგებისთვის. `console.error` **stderr**-ში, შეტყობინებებისთვის. ასე შეუძლია ვინმეს შედეგი `node import.js > result.txt`-ით შეინახოს და შეცდომები მაინც დაინახოს.

## სუფთად დასრულება {#shutdown}

სერვერის განახლებისას სისტემა სიგნალს აგზავნის: `SIGTERM` (გთხოვ, გაჩერდი) ან `SIGINT`, როცა `Ctrl` + `C`-ს აჭერ. რამდენიმე წამში მოდის `SIGKILL`, რომლის დამუშავებაც შეუძლებელია. შუალედში დასალაგებლად დრო გაქვს:

```js title="shutdown.js"
async function shutdown(signal) {
  console.error(`${signal} received, shutting down`);
  server.close(); // accept no new requests, finish the current ones
  await database.end();
}

process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
```

ამ კოდის გარეშე შეცდომას იღებს ყველა, ვინც განახლების მომენტში მოთხოვნის შუაში იყო.

## ხშირი შეცდომები {#mistakes}

:::mistake[if (process.env.DEBUG)]
`DEBUG=false`-ის შემთხვევაში ეს ჭეშმარიტია, რადგან `"false"` არაცარიელი ტექსტია. შეადარე `=== "true"`-ს.
:::

:::mistake[process.env-ის ყველგან წაკითხვა]
ამ დროს არავინ იცის, რომელი ცვლადები არსებობს, შეცდომა კი მხოლოდ გვიან ჩნდება. წაიკითხე ისინი ერთ ადგილას.
:::

:::mistake[მთელი process.env-ის log-ში ჩაწერა]
ამ დროს ყველა საიდუმლოც log-შია. ჩაწერე მხოლოდ ცალკეული, უწყინარი მნიშვნელობები.
:::

:::mistake[process.exit() პირდაპირ output-ის შემდეგ]
ბოლო ხაზები შეიძლება დაიკარგოს. დააყენე `process.exitCode` და პროგრამა თავისით დასრულდეს.
:::

## პრაქტიკა {#practice}

::exercise{slug="process-read-config"}

::exercise{slug="process-predict-env"}

::exercise{slug="process-fix-debug"}

::exercise{slug="process-complete-start"}

::exercise{slug="process-what-goes-where"}

::exercise{slug="process-graceful-stop"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
