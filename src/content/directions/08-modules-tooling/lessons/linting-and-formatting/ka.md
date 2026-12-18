---
title: Linting და ფორმატირება
summary: Linter საეჭვო კოდს გაშვებამდე პოულობს, ფორმატერი კი ჰარებზე ყოველგვარ კამათს ასრულებს. ამ გაკვეთილში ნახავ, როგორ გამართო ESLint და Prettier, წაიკითხო მათი შეტყობინებები და უზრუნველყო, რომ ისინი არავის დაავიწყდეს.
objectives:
  - linter-ისა და ფორმატერის ამოცანების გარჩევა
  - ESLint-ისა და Prettier-ის გამართვა პროექტში
  - წესის შეტყობინების წაკითხვა და გონივრული რეაგირება
  - შემოწმებების ავტომატურად გაშვება
---

## რატომ უნდა შეამოწმოს ეს მანქანამ {#why}

ცვლადი, რომელსაც არავინ იყენებს, დავიწყებული `await`, `=` `===`-ის ნაცვლად: ასეთი შეცდომა ადვილად გამოგვრჩება და ძვირი ჯდება, თუ მომხმარებელი იპოვის. ამავე დროს გუნდები კოდის განხილვისას საათებს კარგავენ ისეთ კითხვებზე, როგორიცაა "ერთმაგი თუ ორმაგი ბრჭყალი?". ორივე შეიძლება პროგრამას მივანდოთ. ის არასდროს იღლება და არაფერს იღებს პირადულად.

:::beginner
წარმოიდგინე, რომ წერილი დაწერე.

- **ფორმატერი** გადამბეჭდავია. ის სუფთად გადაწერს, ერთნაირი ველებითა და აბზაცებით. შინაარსი იგივე რჩება.
- **Linter** კორექტორია. ის კითხულობს და ამბობს: "აქ ახსენებ ბატონ ბერიძეს, რომელიც შემდეგ აღარსად ჩანს. ასე გინდოდა?"

JavaScript-ში ჩვეულებრივ **Prettier** აფორმატებს, **ESLint** კი ამოწმებს:

```js
// written in a hurry
const   total=items.reduce( (a,b)=>a+b,0 )
const unused = 5

// after Prettier
const total = items.reduce((a, b) => a + b, 0);
const unused = 5;
```

Prettier-მა ჰარები მოაწესრიგა. Linter კი დამატებით გვატყობინებს: `'unused' is assigned a value but never used`.

რედაქტორი ისე გამართე, რომ ყოველი შენახვისას დააფორმატოს. ორ დღეში მის გარეშე მუშაობა აღარ მოგინდება.
:::

:::deep

## როგორ კითხულობს linter კოდს {#ast}

ESLint ტექსტში არ ეძებს. ჯერ მას ხედ აქცევს, რომელსაც **abstract syntax tree** (AST) ჰქვია. `a = 1` ხდება `AssignmentExpression` მარცხენა და მარჯვენა მხარით. წესი კვანძების გარკვეულ სახეებზე რეგისტრირდება და თითოეულისთვის გამოიძახება. ამიტომ მას კომენტარში დაწერილი `var` ნამდვილში არ ერევა. საიტზე astexplorer.net ნებისმიერი კოდის ხეს ნახავ.

## საკუთარი წესების დაწერა {#own-rules}

თუ შენი გუნდი ერთსა და იმავე შეცდომას იმეორებს, მისი თავიდან აცილება წესს შეუძლია:

```js title="no-alert-rule.js"
export default {
  meta: { type: "suggestion", messages: { noAlert: "Use the dialog component instead of alert." } },
  create(context) {
    return {
      CallExpression(node) {
        if (node.callee.name === "alert") {
          context.report({ node, messageId: "noAlert" });
        }
      },
    };
  },
};
```

ხშირად ესეც არ გჭირდება, რადგან `no-restricted-syntax`-სა და `no-restricted-imports`-ს რამის აკრძალვა კონფიგურაციის რამდენიმე ხაზით შეუძლია.

## წესები, რომლებმაც ტიპები იცის {#typed-rules}

`typescript-eslint`-ით წესებს ტიპების გამოყენებაც შეუძლია. გამოტოვებული `await`-ის საიმედოდ პოვნა მხოლოდ ასეა შესაძლებელი (`no-floating-promises`). ასეთი წესები საგრძნობლად ნელია, რადგან მთელი პროექტის ტიპები უნდა შემოწმდეს.
:::

## გამართვა {#setup}

```bash
npm install -D eslint @eslint/js prettier eslint-config-prettier
```

```js title="eslint.config.js"
import js from "@eslint/js";
import prettier from "eslint-config-prettier";

export default [
  { ignores: ["dist/"] },
  js.configs.recommended,
  {
    rules: {
      "no-var": "error",
      eqeqeq: "error",
      "no-console": "warn",
    },
  },
  prettier, // turns off rules that would contradict Prettier
];
```

```json title="package.json"
{
  "scripts": {
    "lint": "eslint .",
    "format": "prettier --write .",
    "format:check": "prettier --check ."
  }
}
```

თითოეულ წესს დონე აქვს: `"off"`, `"warn"` ან `"error"`. შეცდომის შემთხვევაში ბრძანება წარუმატებლად სრულდება, რაც ავტომატურ პროცესებს აჩერებს. რეკომენდებული წესებით დაიწყე და სხვები მხოლოდ მაშინ დაამატე, როცა მიზეზი გაქვს.

## სასარგებლო წესები {#rules}

| წესი                     | რას გვაცილებს                                                |
| ------------------------ | ------------------------------------------------------------ |
| `no-unused-vars`         | ძველი კოდის ნარჩენებს და სახელში ბეჭდვის შეცდომებს           |
| `no-undef`               | არარსებული სახელის გამოყენებას                               |
| `eqeqeq`                 | `==`-ს თავისი მოულოდნელი გარდაქმნებით                        |
| `no-var`, `prefer-const` | ძველ გამოცხადებებსა და უნებლიე ხელახალ მინიჭებას             |
| `no-fallthrough`         | `switch`-ში დავიწყებულ `break`-ს                             |
| `no-await-in-loop`       | მოთხოვნებს, რომლებიც ერთმანეთს უმიზეზოდ ელოდება              |

## შეტყობინების წაკითხვა {#reading}

```text
/src/cart.js
  12:7   error    'total' is assigned a value but never used  no-unused-vars
  18:15  error    Expected '===' and instead saw '=='         eqeqeq
  25:3   warning  Unexpected console statement                no-console

3 problems (2 errors, 1 warning)
```

მარცხნიდან მარჯვნივ: ხაზი და სვეტი, დონე, რა არის არასწორი და წესის სახელი. სახელი ESLint-ის საიტზე შეგიძლია მოძებნო, სადაც მიზეზია ახსნილი. `eslint --fix` ბევრ რამეს ავტომატურად ასწორებს.

თუ წესი ერთ კონკრეტულ ადგილას მართლა არ უხდება, მხოლოდ იქ გათიშე და მიზეზი მიუწერე:

```js
// eslint-disable-next-line no-await-in-loop -- the server allows only one request at a time
await sendBatch(batch);
```

## ამაზე ფიქრი არავის სჭირდება {#automation}

შემოწმება, რომლის დავიწყებაც შეიძლება, დაავიწყდებათ. სამი ადგილი, სწრაფიდან საიმედომდე:

1. **რედაქტორში**: შეცდომა კრეფისას ჩნდება, ფორმატირება კი შენახვისას ხდება.
2. **Commit-მდე**: `husky`-სა და `lint-staged`-ის მსგავსი ხელსაწყოები მხოლოდ შეცვლილ ფაილებს ამოწმებს.
3. **სერვერზე (CI)**: `npm run lint` და `npm run format:check` ყოველ ცვლილებაზე ეშვება. ეს ნაბიჯი გადამწყვეტია, რადგან გვერდს ვერავინ აუვლის.

მესამე ნაბიჯში გამოიყენე `--check` და არა `--write`. სერვერმა პრობლემა უნდა შეგვატყობინოს და არა ფაილები შეუმჩნევლად შეცვალოს.

## ხშირი შეცდომები {#mistakes}

:::mistake[წესის გათიშვა შეტყობინების წაკითხვის ნაცვლად]
უმეტეს შემთხვევაში შეტყობინება მართალია. ჯერ იკითხე, რომელი შეცდომისგან გიცავს.
:::

:::mistake[ფორმატირების linter-ისთვის მინდობა]
ორი ხელსაწყო, რომელიც ჰარებს ძრავს, ერთმანეთის წინააღმდეგ მუშაობს. ფორმატირება მხოლოდ Prettier-ის საქმეა.
:::

:::mistake[ასობით გაფრთხილება]
მათ აღარავინ კითხულობს და მნიშვნელოვანი მათში იკარგება. ან წესი მნიშვნელოვანია და შეცდომაა, ან გათიშე.
:::

:::mistake[ყველაფრის დაფორმატება სხვა ცვლილებასთან ერთად]
ამ დროს ნამდვილ ცვლილებას ვერავინ იპოვის. მთელი პროექტი ერთხელ, ცალკე commit-ით დააფორმატე.
:::

## პრაქტიკა {#practice}

::exercise{slug="linting-find-var"}

::exercise{slug="linting-predict-report"}

::exercise{slug="linting-fix-warnings"}

::exercise{slug="linting-complete-config"}

::exercise{slug="linting-who-does-what"}

::exercise{slug="linting-run-rules"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
