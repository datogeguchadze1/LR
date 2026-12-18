---
title: ფაილები და მისამართები
summary: Node.js-ით შენი პროგრამა ფაილებს კითხულობს და წერს. ამ გაკვეთილში ნახავ უმნიშვნელოვანეს ფუნქციებს, როგორ ააწყო მისამართები, რომლებიც ყველა კომპიუტერზე მუშაობს, როგორ ჩაწერო უსაფრთხოდ და როგორ არ მიუშვა მომხმარებლები იმ ფაილებთან, რომლებიც მათ არ ეხებათ.
objectives:
  - ფაილების წაკითხვა, ჩაწერა და წაშლა node:fs/promises-ით
  - მისამართების აწყობა node:path-ით
  - არარსებული ფაილებისა და სხვა შეცდომების დამუშავება
  - პროგრამის დაცვა path traversal-ისგან
---

## რატომ სჭირდება ფაილებს სიფრთხილე {#why}

ფაილის წაკითხვას ერთი ხაზი სჭირდება. მაინც ბევრი რამ ფუჭდება: პროგრამა Windows-ზე მუშაობს, Linux სერვერზე კი არა. კონფიგურაციას ვერ პოულობს, რადგან სხვა საქაღალდიდან გაუშვეს. ჩაწერისას მომხდარი ავარია ნახევარ ფაილს ტოვებს. ან ვიღაც სურათს `../../.env` ითხოვს და ყველა შენს პაროლს იღებს. თითოეულს მარტივი წამალი აქვს, თუ ის იცი.

:::beginner
წარმოიდგინე დიდი კარადა უჯრებით. უჯრები **საქაღალდეებია**, მათში მყოფი ფურცლები კი **ფაილები**. **მისამართი** (path) გზას აღწერს: კარადა, მესამე უჯრა, ლურჯი საქაღალდე, ფურცელი "notes".

```js title="notes.js"
import { readFile, writeFile } from "node:fs/promises";

await writeFile("notes.txt", "Buy tea");

const text = await readFile("notes.txt", "utf8");
console.log(text); // Buy tea
```

ორივე ფუნქციას დრო სჭირდება, რადგან დისკი მეხსიერებასთან შედარებით ნელია. ამიტომ ისინი promise-ს აბრუნებს და შენ `await`-ს წერ.

`"utf8"` ამბობს, როგორ იქცევა ბაიტები ასოებად. თუ გამოტოვებ, ტექსტის ნაცვლად ნედლ ბაიტებს მიიღებ.
:::

:::deep

## ჩაწერა ნახევარი ფაილის გარეშე {#atomic}

`writeFile` ჯერ ფაილს აცარიელებს და შემდეგ ავსებს. თუ პროგრამა შუაში ჩავარდა, შიგთავსი დაკარგულია. ამიტომ მნიშვნელოვანი მონაცემი ჯერ მეორე ფაილში იწერება, რომელსაც შემდეგ სახელს უცვლიან. ერთი დისკის ფარგლებში სახელის შეცვლა ერთი ნაბიჯით ხდება:

```js title="safe-write.js"
import { rename, writeFile } from "node:fs/promises";

async function writeSafely(path, content) {
  const temporary = `${path}.${process.pid}.tmp`;
  await writeFile(temporary, content);
  await rename(temporary, path);
}
```

## ჯერ ნუ იკითხავ, პირდაპირ სცადე {#race}

```js
if (existsSync(path)) {
  await readFile(path); // the file may have been deleted in the meantime
}
```

კითხვასა და მოქმედებას შორის შეიძლება სხვა პროგრამა ჩაერიოს. ამას **race condition** ჰქვია, ტექნიკური ტერმინით TOCTOU (time of check to time of use). მოქმედება პირდაპირ სცადე და შეცდომა დაამუშავე. თუ ფაილი მხოლოდ მაშინ უნდა შეიქმნას, როცა ჯერ არ არსებობს, `writeFile(path, text, { flag: "wx" })` ორივეს ერთი ნაბიჯით აკეთებს.

## ბმულები და ნამდვილი მისამართი {#symlinks}

სიმბოლური ბმული ფაილია, რომელიც სხვაზე მიუთითებს. ამიტომ უწყინარი შესახედაობის მისამართმა შეიძლება ნებადართული საქაღალდიდან გაგიყვანოს. `realpath` ყველა ბმულს ხსნის. გამოიყენე მკაცრი შემოწმებისთვის, თუ მომხმარებლებს თავად შეუძლიათ ფაილების შექმნა.
:::

## უმნიშვნელოვანესი ფუნქციები {#functions}

ყველა `node:fs/promises`-შია:

| ფუნქცია                                | ამოცანა                                                    |
| -------------------------------------- | ---------------------------------------------------------- |
| `readFile(path, "utf8")`               | ყველაფრის მეხსიერებაში წაკითხვა                            |
| `writeFile(path, text)`                | ფაილის შექმნა ან გადაწერა                                  |
| `appendFile(path, text)`               | ბოლოში დამატება                                            |
| `mkdir(path, { recursive: true })`     | საქაღალდის შექმნა, შუალედურებთან ერთად                     |
| `readdir(path, { withFileTypes: true })` | საქაღალდის შიგთავსის ჩამოთვლა                            |
| `stat(path)`                           | ზომა, თარიღები, ფაილია თუ საქაღალდე                        |
| `rename(from, to)`                     | სახელის შეცვლა ან გადატანა                                 |
| `copyFile(from, to)`                   | კოპირება                                                   |
| `rm(path, { recursive: true, force: true })` | წაშლა, ნაგვის ყუთის გარეშე                           |

ძალიან დიდი ფაილებისთვის `readFile` არ გამოდგება, რადგან ყველაფერი მეხსიერებაში უნდა ეტეოდეს. მათთვის არსებობს stream-ები, რომლებსაც მომდევნო გაკვეთილებში გაიცნობ.

## როცა რაღაც აკლია {#errors}

ფაილური სისტემის შეცდომებს `code` აქვს:

| Code        | მნიშვნელობა                                     |
| ----------- | ----------------------------------------------- |
| `ENOENT`    | ფაილი ან საქაღალდე არ არსებობს                  |
| `EEXIST`    | უკვე არსებობს                                   |
| `EACCES`    | უფლება არ არის                                  |
| `EISDIR`    | ეს საქაღალდეა და არა ფაილი                      |
| `ENOTEMPTY` | საქაღალდე ცარიელი არ არის                       |

```js title="config.js"
async function loadConfig(path) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return {}; // no file: use the defaults
    throw error; // anything else is a real problem
  }
}
```

დაიჭირე მხოლოდ ის შემთხვევა, რომელსაც ელოდები. დაზიანებული კონფიგურაცია "არ არსებობს"-ად შეუმჩნევლად არ უნდა გავიდეს.

## მისამართების აწყობა {#paths}

Windows `\`-ით ყოფს, ყველა დანარჩენი `/`-ით. მისამართს `+`-ით ნუ ააწყობ:

```js title="paths.js"
import path from "node:path";

path.join("data", "users", "nino.json"); // data/users/nino.json, on Windows with \
path.resolve("data"); // complete path from the current folder
path.basename("/photos/tea.jpg"); // tea.jpg
path.extname("/photos/tea.jpg"); // .jpg
path.dirname("/photos/tea.jpg"); // /photos
```

`join` ალაგებს კიდეც: `join("data", "..", "logs")` იძლევა `logs`-ს. პრინციპი სტეკია:

```js title="normalise.js" runnable
function normalise(path) {
  const parts = [];
  for (const part of path.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return parts.join("/");
}

console.log(normalise("data/./users/../logs/app.txt")); // data/logs/app.txt
```

## რის მიმართ? {#relative}

`readFile("config.json")` შენი პროგრამის გვერდით კი არ ეძებს, არამედ იმ საქაღალდეში, საიდანაც ის **გაუშვეს** (`process.cwd()`). ამიტომ მუშაობს პროგრამა შენს კომპიუტერზე, სერვისის მიერ გაშვებული კი აღარ. ფაილებისთვის, რომლებიც პროგრამას ეკუთვნის, თავად მოდულიდან დაიწყე:

```js title="beside.js"
import { join } from "node:path";

const template = join(import.meta.dirname, "templates", "mail.html");
```

## მომხმარებლისგან მიღებული მისამართები {#traversal}

ვთქვათ, სერვერი ფაილებს გასცემს, სახელი კი მისამართიდან მოდის:

```js
const file = join("/srv/uploads", request.params.name);
```

სახელით `../../etc/passwd` ეს `/etc/passwd` ხდება. ამ შეტევას **path traversal** ჰქვია. ჯერ სრული მისამართი გამოთვალე და შემდეგ შეამოწმე, დევს თუ არა ის ნებადართულ საქაღალდეში:

```js title="safe.js"
import { resolve, sep } from "node:path";

function insideFolder(folder, name) {
  const root = resolve(folder);
  const target = resolve(root, name);
  if (!target.startsWith(root + sep)) throw new Error("Not allowed");
  return target;
}
```

ბოლოში გამყოფი მნიშვნელოვანია. მის გარეშე `/srv/uploads-private`-იც მიღებული იქნებოდა. კიდევ უკეთესია, მომხმარებლის სახელები საერთოდ არ გამოიყენო და ფაილებს შემთხვევითი იდენტიფიკატორი თავად მიანიჭო.

## ხშირი შეცდომები {#mistakes}

:::mistake[ჩაწერისას await-ის დავიწყება]
პროგრამა გრძელდება ან სრულდება კიდეც, სანამ ფაილი დასრულდება, შეცდომები კი იკარგება.
:::

:::mistake[ყოველი შეცდომის "ფაილი არ არის"-ად დაჭერა]
ამ დროს უფლების უქონლობა ან სავსე დისკი შეუმჩნეველი რჩება. შეამოწმე `error.code`.
:::

:::mistake[მისამართის +-ითა და /-ით აწყობა]
სხვა სისტემაზე ან ზედმეტი დახრილი ხაზის შემთხვევაში ის იშლება. `join` ორივეს ითვალისწინებს.
:::

:::mistake[rm-ის რეკურსიულად გამოძახება შეუმოწმებელ მისამართზე]
თუ ცვლადი ცარიელია, შეიძლება გაცილებით მეტი წაშალო, ვიდრე გინდოდა. ჯერ მისამართი შეამოწმე და უწყინარ საქაღალდეზე სცადე.
:::

## პრაქტიკა {#practice}

::exercise{slug="files-normalise-path"}

::exercise{slug="files-predict-paths"}

::exercise{slug="files-fix-config"}

::exercise{slug="files-complete-read"}

::exercise{slug="files-true-statements"}

::exercise{slug="files-safe-path"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
