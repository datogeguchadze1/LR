---
title: Canvas-ის საფუძვლები
summary: Canvas-ით პირდაპირ პიქსელებით ხატავ, იქნება ეს დიაგრამა, თამაში თუ სურათის დამუშავება. ამ გაკვეთილში ნახავ კოორდინატთა სისტემას, ფიგურებს, path-ებსა და ტექსტს, როგორ მუშაობს ანიმაცია და როდის სჯობს SVG.
objectives:
  - მართკუთხედების, path-ებისა და ტექსტის დახატვა canvas-ზე
  - მონაცემების კოორდინატებად გარდაქმნა
  - ანიმაციის აწყობა გასუფთავებით, განახლებითა და დახატვით
  - სწორი არჩევანი canvas-ს, SVG-სა და HTML-ს შორის
---

## როცა HTML საკმარისი არ არის {#why}

თამაში ათასი მოძრავი ვარსკვლავით, დიაგრამა ასი ათასი წერტილით, ფოტოს ფილტრი: თითოეული მათგანი რომ DOM ელემენტი ყოფილიყო, ბრაუზერი ხელს ჩაიქნევდა. `<canvas>` ერთადერთი ელემენტია, ცარიელი ფურცელი, რომელზეც შენი პროგრამა ხატავს. ამ თავისუფლების ფასი ისაა, რომ ბრაუზერმა შენი ნახატის შესახებ არაფერი იცის. ეს მხოლოდ საღებავია ქაღალდზე.

:::beginner
წარმოიდგინე უჯრიანი ფურცელი და კალამი.

```html
<canvas id="picture" width="300" height="150"></canvas>
```

```js
const canvas = document.querySelector("#picture");
const ctx = canvas.getContext("2d"); // the pen box

ctx.fillStyle = "teal"; // choose a colour
ctx.fillRect(20, 30, 100, 50); // paint a rectangle
```

ოთხი რიცხვი ნიშნავს: 20 მარჯვნივ, 30 **ქვემოთ**, 100 სიგანე და 50 სიმაღლე.

ეს მთავარი სიურპრიზია: ნულოვანი წერტილი **ზედა მარცხენა** კუთხეშია, `y` კი **ქვემოთ** იზრდება და არა ზემოთ, როგორც მათემატიკაში.

რაც დახატე, რჩება. თუ შემდეგ `fillStyle`-ს შეცვლი, მართკუთხედი თავის ფერს ინარჩუნებს. ხოლო თუ რამე უნდა მოძრაობდეს, ფურცელი უნდა გაასუფთავო და ყველაფერი თავიდან დახატო.
:::

:::deep

## მკვეთრი ყველა ეკრანზე {#device-pixels}

Canvas-ს ორი ზომა აქვს. ატრიბუტები `width` და `height` მისი პიქსელების რაოდენობას განსაზღვრავს, CSS კი იმას, რა ზომისა ჩანს. ტელეფონზე ერთი CSS პიქსელი ორი ან სამი ნამდვილისგან შედგება. თუ ამას არ გაითვალისწინებ, ყველაფერი ბუნდოვანია:

```js
function setupCanvas(canvas, width, height) {
  const scale = window.devicePixelRatio || 1;
  canvas.width = width * scale;
  canvas.height = height * scale;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  return ctx;
}
```

`canvas.width`-ის მინიჭება მთელ canvas-საც ასუფთავებს და ყველა პარამეტრს საწყისზე აბრუნებს.

## მდგომარეობის შენახვა {#state}

კონტექსტი იმახსოვრებს ფერებს, ხაზის სისქესა და გარდაქმნებს. `save()` მიმდინარე მდგომარეობას სტეკზე დებს, `restore()` კი უკან აბრუნებს. მათი ადგილი ყველაფრის გარშემოა, რაც კოორდინატთა სისტემას აძრობს ან აბრუნებს, თორემ ცვლილებები გროვდება.

## უფრო სწრაფი ხატვა {#performance}

ფერი იშვიათად შეცვალე, ბევრი ფიგურა ერთ path-ში შეაგროვე, უცვლელი ფონი კი ქვემოთ მდებარე მეორე canvas-ზე დახატე. `OffscreenCanvas`-ით ხატვა worker-ს შეუძლია, გვერდის დაბლოკვის გარეშე.

## წვდომა პიქსელებთან {#pixels}

`getImageData` აბრუნებს მასივს, რომელშიც თითო პიქსელზე ოთხი რიცხვია: წითელი, მწვანე, ლურჯი და გაუმჭვირვალობა. თუ სურათი სხვა სერვერიდან CORS ნებართვის გარეშე მოდის, canvas "დაბინძურებულად" ითვლება და წაკითხვა `SecurityError`-ს იწვევს.
:::

## ფიგურები, path-ები და ტექსტი {#drawing}

| ამოცანა               | ბრძანებები                                                       |
| --------------------- | ---------------------------------------------------------------- |
| შევსებული მართკუთხედი | `fillRect(x, y, width, height)`                                  |
| მართკუთხედის კონტური  | `strokeRect(x, y, width, height)`                                |
| წაშლა                 | `clearRect(x, y, width, height)`                                 |
| ხაზი                  | `beginPath()`, `moveTo(x, y)`, `lineTo(x, y)`, `stroke()`        |
| წრე                   | `beginPath()`, `arc(x, y, radius, 0, Math.PI * 2)`, `fill()`     |
| ტექსტი                | `font = "16px sans-serif"`, `fillText("Tea", x, y)`              |
| სურათი                | `drawImage(image, x, y)`, მხოლოდ ჩატვირთვის შემდეგ               |

ხაზები და წრეები **path**-ებია. ჯერ ფიგურას აღწერ, შემდეგ კი ამბობ, შეივსოს თუ შემოიხაზოს. ყოველი ახალი ფიგურა `beginPath()`-ით იწყება.

```js title="smiley.js"
ctx.beginPath();
ctx.arc(75, 75, 50, 0, Math.PI * 2);
ctx.fillStyle = "gold";
ctx.fill();

ctx.beginPath();
ctx.arc(75, 75, 30, 0, Math.PI); // half a circle: the mouth
ctx.stroke();
```

## მონაცემებიდან კოორდინატებამდე {#scaling}

დიაგრამისთვის მნიშვნელობები პიქსელებად უნდა გარდაიქმნას. ორი რამ არის მნიშვნელოვანი: უდიდესმა მნიშვნელობამ მთელი სიმაღლე უნდა გამოიყენოს და `y` ქვემოთ არის მიმართული.

```js title="scale.js" runnable
function toY(value, max, height) {
  return height - (value / max) * height;
}

console.log(toY(0, 50, 200)); // 200
console.log(toY(50, 50, 200)); // 0
console.log(toY(25, 50, 200)); // 100
```

მნიშვნელობა 0 ქვემოთაა, ანუ `y = 200`-ზე, უდიდესი კი ზემოთ, `y = 0`-ზე.

## მოძრაობა {#animation}

ყველა ანიმაცია ერთსა და იმავე სამ ნაბიჯს იმეორებს: **გაასუფთავე**, **განაახლე**, **დახატე**.

```js title="ball.js"
const ball = { x: 50, y: 50, speedX: 120, speedY: 90, radius: 10 };
let last = performance.now();

function frame(now) {
  const seconds = (now - last) / 1000;
  last = now;

  ctx.clearRect(0, 0, width, height);

  ball.x += ball.speedX * seconds;
  ball.y += ball.speedY * seconds;
  if (ball.x < ball.radius || ball.x > width - ball.radius) ball.speedX *= -1;
  if (ball.y < ball.radius || ball.y > height - ball.radius) ball.speedY *= -1;

  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fill();

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
```

სიჩქარე პიქსელებშია ერთ **წამში**. ამიტომ ბურთი ყველა ეკრანზე ერთნაირად სწრაფად მოძრაობს.

## Canvas, SVG თუ HTML? {#choice}

|                       | Canvas                          | SVG                                | HTML და CSS             |
| --------------------- | ------------------------------- | ---------------------------------- | ----------------------- |
| რისგან შედგება        | პიქსელებისგან                   | DOM ელემენტებისგან                 | DOM ელემენტებისგან      |
| ფიგურაზე დაწკაპუნება  | თავად უნდა გამოთვალო            | ჩვეულებრივი event-ები              | ჩვეულებრივი event-ები   |
| გადიდებისას           | ბუნდოვანი ხდება                 | მკვეთრი რჩება                      | მკვეთრი რჩება           |
| ათასობით ობიექტი      | სწრაფია                         | ნელია                              | ნელია                   |
| Screen reader         | ვერ ხედავს                      | შესაძლებელია                       | კარგად                  |
| რას უხდება            | თამაშებს, დიდ მონაცემს, ფოტოებს | სიმბოლოებს, დიაგრამებს, რუკებს     | ტექსტსა და ინტერფეისს   |

Canvas screen reader-ს არაფერს ეუბნება. მიეცი მას აღწერა `role="img"`-ითა და `aria-label`-ით, მნიშვნელოვანი მონაცემები კი ცხრილადაც აჩვენე.

## ხშირი შეცდომები {#mistakes}

:::mistake[ზომის მხოლოდ CSS-ით დაყენება]
ატრიბუტების გარეშე canvas-ს 300 × 150 პიქსელი აქვს და CSS მათ წელავს. ყველაფერი ბუნდოვანი და დამახინჯებულია.
:::

:::mistake[beginPath-ის დავიწყება]
ამ დროს ყოველი `stroke()` ყველა წინა ხაზსაც თავიდან ხატავს. ყველაფერი სულ უფრო ნელდება, ფერები კი ირევა.
:::

:::mistake[გაუსუფთავებლობა]
`clearRect`-ის გარეშე მოძრავი ბურთი უკან კვალს ტოვებს.
:::

:::mistake[სურათის დახატვა ჩატვირთვამდე]
ამ დროს `drawImage` შეცდომის შეტყობინების გარეშე არაფერს ხატავს. დაელოდე `load` event-ს ან `await image.decode()`-ს.
:::

## პრაქტიკა {#practice}

::exercise{slug="canvas-bar-chart"}

::exercise{slug="canvas-predict-points"}

::exercise{slug="canvas-fix-grid"}

::exercise{slug="canvas-complete-circle"}

::exercise{slug="canvas-or-svg"}

::exercise{slug="canvas-bounce"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
