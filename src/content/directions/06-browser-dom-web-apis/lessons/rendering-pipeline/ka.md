---
title: Rendering Pipeline
summary: JavaScript-ში გაკეთებულ ცვლილებასა და ეკრანზე ახალ სურათს შორის რამდენიმე ნაბიჯია, ზოგი მათგანი კი სხვებზე გაცილებით ძვირი ჯდება. ეს გაკვეთილი ერთი კადრის გზას მიჰყვება და გაჩვენებს, როგორ შეინარჩუნო გლუვი ანიმაცია.
objectives:
  - ნაბიჯების დასახელება HTML-იდან და CSS-იდან პიქსელებამდე
  - იმ ცვლილებების გარჩევა, რომლებიც layout-ს, paint-ს ან მხოლოდ compositing-ს იწვევს
  - ციკლებში იძულებითი layout-ის თავიდან აცილება
  - ვიზუალური ცვლილებების დაგეგმვა requestAnimationFrame-ით
---

## რატომ იჭედება ზოგი გვერდი {#why}

ეკრანების უმეტესობა წამში 60 სურათს აჩვენებს. თითოეულისთვის ბრაუზერს დაახლოებით 16 მილიწამი აქვს და მის ნაწილს თავად საჭიროებს. თუ დროულად ვერ მოასწრო, სურათი იგივე რჩება და ანიმაცია ხტუნავს. მიზეზი ხშირად ზედმეტი გამოთვლა კი არა, არასწორ ადგილას დაწერილი უწყინარი ხაზია, მაგალითად `element.offsetHeight`.

:::beginner
წარმოიდგინე თეატრი, რომელმაც წამში 60-ჯერ ახალი სცენა უნდა აჩვენოს. ყოველი სცენის წინ ერთი და იგივე სამუშაო სრულდება ერთი და იმავე თანმიმდევრობით:

1. **Style**: ვის რომელი კოსტიუმი აცვია? ბრაუზერი ადგენს, რომელი CSS წესები ეხება თითოეულ ელემენტს.
2. **Layout**: ვინ სად დგას და რამდენი ადგილი სჭირდება? ის ზომებსა და მდებარეობას ითვლის.
3. **Paint**: კოსტიუმები და დეკორაციები იხატება.
4. **Composite**: მზა ფენები ერთმანეთზე ლაგდება და ფარდა იხსნება.

თუ ვინმე მხოლოდ ქუდის ფერს იცვლის, არავის უწევს გადაადგილება. თუ ვინმე ორჯერ უფრო განიერი ხდება, ყველა დანარჩენმა უნდა გაიწიოს. ამიტომ **სიგანის** შეცვლა ძვირია, **ფერის** უფრო იაფი, მზა ფენის **transform**-ით გადაადგილება კი ყველაზე იაფი.
:::

:::deep

## ფაილიდან პირველ სურათამდე {#first-render}

HTML პარსერი DOM-ს აწყობს, მეორე კი სტილებისგან CSSOM-ს. ერთად მათგან **render tree** მიიღება, რომელშიც მხოლოდ ის არის, რაც ჩანს. `display: none` ელემენტი მასში არ არის, `visibility: hidden` კი არის და ადგილსაც იკავებს.

Stylesheet ხატვას ბლოკავს, რადგან სხვაგვარად გვერდი ჯერ სტილის გარეშე გამოჩნდებოდა. სკრიპტი `defer`-ისა და `async`-ის გარეშე პარსერს აჩერებს. `defer`-ით სკრიპტი წაკითხვის დასრულების შემდეგ, მითითებული თანმიმდევრობით ეშვება, `async`-ით კი როგორც კი ჩაიტვირთება.

## ფენები {#layers}

ზოგი ელემენტი საკუთარ ფენას იღებს, მაგალითად `will-change: transform`-ით, 3D transform-ით ან `<video>`. ასეთ ფენებს ვიდეობარათი ხელახლა დახატვის გარეშე ამოძრავებს, მაშინაც, როცა მთავარი ნაკადი დაკავებულია. თუმცა თითოეულ ფენას მეხსიერება სჭირდება. ასობით ელემენტზე `will-change` გვერდს ანელებს.

## შედეგების შეზღუდვა {#containment}

`contain: content` გვპირდება, რომ ელემენტის შიგთავსი გარეთ არაფერზე მოქმედებს. ამ დროს ბრაუზერი მხოლოდ ამ ნაწილს ითვლის თავიდან. `content-visibility: auto` უფრო შორს მიდის და ხილული ზონის გარეთ layout-სა და paint-ს საერთოდ გამოტოვებს. `contain-intrinsic-size`-თან ერთად, რომ გადახვევის ზოლი არ ხტუნავდეს, ეს ძალიან გრძელ გვერდებს ბევრად აჩქარებს.
:::

## რომელი ცვლილება რა ღირს? {#costs}

| ცვლილება                                        | Style | Layout | Paint | Composite |
| ----------------------------------------------- | ----- | ------ | ----- | --------- |
| `width`, `height`, `top`, `margin`, `font-size` | კი    | კი     | კი    | კი        |
| `color`, `background`, `box-shadow`             | კი    | არა    | კი    | კი        |
| `transform`, `opacity`                          | კი    | არა    | არა   | კი        |

ანიმაციისთვის აქედან მარტივი წესი გამოდის: ამოძრავე `transform`-ით `left`-ისა და `top`-ის ნაცვლად, გააქრე და გამოაჩინე კი `opacity`-ით.

```css title="menu.css"
.menu {
  transform: translateX(-100%);
  transition: transform 200ms;
}

.menu.open {
  transform: none;
}
```

## ბრაუზერი გელოდება {#batching}

თუ ელემენტს ზედიზედ სამჯერ შეცვლი, ბრაუზერი სამჯერ არ ხატავს. ის იმახსოვრებს, რომ რაღაც შეიცვალა, და ყველაფერს ერთხელ ითვლის, მომდევნო სურათის წინ.

ეს უპირატესობა იკარგება, როცა ისეთ კითხვას უსვამ, რომელზე პასუხიც მხოლოდ გამოთვლის შემდეგ შეუძლია:

```js title="forced.js"
box.style.width = "200px";
console.log(box.offsetHeight); // the browser must calculate the layout immediately
```

ასეთი property-ები და მეთოდებია, მაგალითად, `offsetWidth`, `offsetHeight`, `clientHeight`, `scrollTop`, `getBoundingClientRect()` და `getComputedStyle()`. მათი ერთხელ წაკითხვა უწყინარია. ციკლში, ცვლილებების მონაცვლეობით, კი კატასტროფაა, რომელსაც **layout thrashing** ჰქვია:

```js title="thrashing.js"
// Bad: reads and writes alternate, one layout per element
for (const card of cards) {
  card.style.height = `${card.offsetWidth / 2}px`;
}

// Good: first read everything, then write everything
const widths = cards.map((card) => card.offsetWidth);
cards.forEach((card, i) => {
  card.style.height = `${widths[i] / 2}px`;
});
```

განსხვავება შეგიძლია დათვალო, აქ ბრაუზერის პატარა მოდელით:

```js title="model.js" runnable
function createPage() {
  let dirty = false;
  let layouts = 0;
  return {
    write: () => (dirty = true),
    read() {
      if (dirty) layouts++; // the layout must be calculated again
      dirty = false;
    },
    count: () => layouts,
  };
}

const mixed = createPage();
for (let i = 0; i < 100; i++) {
  mixed.read();
  mixed.write();
}
console.log("mixed:", mixed.count()); // mixed: 99

const sorted = createPage();
for (let i = 0; i < 100; i++) sorted.read();
for (let i = 0; i < 100; i++) sorted.write();
console.log("sorted:", sorted.count()); // sorted: 0
```

## ეკრანის ტაქტში {#request-animation-frame}

`requestAnimationFrame` შენს ფუნქციას უშუალოდ მომდევნო სურათის წინ იძახებს. ვიზუალური ცვლილებებისთვის ეს სწორი მომენტია:

```js title="animate.js"
function animate(element, distance, duration) {
  const start = performance.now();

  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    element.style.transform = `translateX(${progress * distance}px)`;
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
```

მდებარეობა **გასული დროით** გამოთვალე და არა გამოძახებების რაოდენობით. ასე ანიმაციას იმავე დროს დასჭირდება ეკრანზეც, რომელიც წამში 120 სურათს აჩვენებს. მარტივი გადასვლებისთვის კი CSS უკეთესი არჩევანია, რადგან შენი კოდის გარეშე მუშაობს.

## მიზეზის პოვნა {#measuring}

Developer tools-ის **Performance** პანელში რამდენიმე წამი ჩაიწერე. გრძელი იისფერი ბლოკები style და layout-ია, მწვანე კი paint. თუ გამოჩნდა გაფრთხილება "Forced reflow", ხელსაწყო იმ ხაზს გიჩვენებს, რომელმაც ის გამოიწვია. Rendering-ის პარამეტრებში "Paint flashing" აჩვენებს, რა იხატება თავიდან.

## ხშირი შეცდომები {#mistakes}

:::mistake[ანიმაცია top-ითა და left-ით]
ამ დროს ყოველ ნაბიჯს გვერდის ნაწილის layout სჭირდება. `transform: translate(...)` ზუსტად ისე გამოიყურება და ვიდეობარათი ასრულებს.
:::

:::mistake[ზომების წაკითხვა ციკლში, ცვლილებებთან ერთად]
ეს ორი ერთმანეთს გამოაცალკევე: ჯერ ყველაფერი წაიკითხე, შემდეგ ყველაფერი ჩაწერე.
:::

:::mistake[setInterval ანიმაციისთვის]
ის ეკრანთან შეთანხმებული არ არის და დამალულ ჩანართშიც აგრძელებს. `requestAnimationFrame` იქ ჩერდება.
:::

:::mistake[ოპტიმიზაცია შეგრძნებით]
ჯერ გაზომე. პრობლემა ხშირად ერთი გრძელი გამოთვლაა და არა ხატვა.
:::

## პრაქტიკა {#practice}

::exercise{slug="rendering-batch-updates"}

::exercise{slug="rendering-predict-layouts"}

::exercise{slug="rendering-fix-animation"}

::exercise{slug="rendering-complete-loop"}

::exercise{slug="rendering-cheap-changes"}

::exercise{slug="rendering-frame-scheduler"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
