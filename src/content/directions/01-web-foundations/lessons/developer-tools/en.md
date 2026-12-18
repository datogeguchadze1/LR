---
title: Developer Tools
summary: Every browser contains a workshop in which you can look inside a page. You see its elements, try out styles, read errors and follow each request. This lesson shows the most important panels and a way of finding a problem step by step.
objectives:
  - Open the developer tools and find the right panel
  - Examine elements and styles and change them as a test
  - Read error messages in the console
  - Follow requests and find out where a problem lies
---

## Why these tools save you hours {#why}

If something does not work, beginners often change the code at random and reload. Professionals look first. Is the element there at all? Which rule sets this colour? Did the server answer? Each of these questions can be answered in seconds, without changing a single line. The tools are already in your browser.

:::beginner
The developer tools are like the open bonnet of a car. The car drives without you looking, but if it makes a noise, you want to see the engine.

This is how you open them:

| System          | Keys                                           |
| --------------- | ---------------------------------------------- |
| Windows, Linux  | `F12` or `Ctrl` + `Shift` + `I`                |
| macOS           | `Cmd` + `Option` + `I`                         |
| With the mouse  | Right-click on an element, then "Inspect"      |

Do it now, on this page. Right-click on a heading and choose "Inspect". Double-click on the text in the tools and write something else.

You have just changed the page. Do not worry, it only applies to you. After reloading, everything is as before, because only the copy in your browser has changed, not the file on the server.
:::

:::deep

## Stopping instead of printing {#breakpoints}

In the **Sources** panel (in Firefox "Debugger") you can click on a line number and set a **breakpoint** there. The program stops at this point, and you see all the variables with their current values. With "Step over" you run it line by line. The instruction `debugger;` in the code does the same as long as the tools are open. A conditional breakpoint, for example `price < 0`, stops only in the case that interests you.

## Simulating bad conditions {#throttling}

In the Network panel you can simulate a slow connection, and in the Performance panel a slow processor. "Disable cache" applies only while the tools are open. Your page is fast on your machine because the server is right next to it. Only with a simulated phone do you see what visitors see.

## Where the code really came from {#source-maps}

In production, code is combined and shortened, and names such as `calculateTotal` become `t`. A **source map** connects the result with the original files, so that the tools can show your own code. If it is missing, the button `{ }` at least makes the text readable again.

## Examining saved data {#storage}

The **Application** panel ("Storage" in Firefox) shows cookies, local storage and caches. If a page behaves strangely only for you, delete its data there, or open it in a private window. If it works there, the cause is in what was saved.
:::

## The most important panels {#panels}

| Panel                        | Question it answers                                       |
| ---------------------------- | --------------------------------------------------------- |
| **Elements** (Inspector)     | What does the HTML look like now, and which styles apply? |
| **Console**                  | Which errors occurred, and what does my code say?         |
| **Network**                  | Which requests were sent, and what came back?             |
| **Sources** (Debugger)       | What happens line by line?                                |
| **Application** (Storage)    | What has the page saved in my browser?                    |

Furthermore, there is a button with a phone symbol, the **device view**. With it you test your page at a width of 360 pixels.

## Elements: what is really there {#elements}

On the left you see the HTML as the browser understood it, including everything that JavaScript added. On the right are the styles of the selected element:

- **Crossed-out lines** have lost. Another rule was stronger, and it stands further up.
- A **warning sign** means that the browser does not understand the line, for example because of a typing error.
- The **checkbox** in front of a line turns it off as a test.
- The **box model** shows padding, border and margin in pixels.

So when a colour has no effect, do not guess. Look up which rule wins.

## Console: what your code says {#console}

Your program can write messages:

```js title="console.js" runnable
const cart = [
  { name: "Tea", price: 4 },
  { name: "Cake", price: 6 },
];

console.log("number of items:", cart.length); // number of items: 2
console.log("first item:", cart[0].name); // first item: Tea
```

Always write a label in front of the value. Otherwise you will later see five numbers and not know which is which. `console.error` and `console.warn` highlight a message, and `console.table(cart)` shows a list as a table.

You can also type JavaScript directly into the console. `$0` stands there for the element currently selected in the Elements panel.

## Reading an error message {#errors}

```text
Uncaught TypeError: Cannot read properties of undefined (reading 'name')
    at showItem (cart.js:12:20)
    at renderCart (cart.js:27:5)
```

Read it in three steps:

1. **What?** `TypeError`: something has a different type than expected. Specifically, `.name` was requested from `undefined`.
2. **Where?** `cart.js`, line 12, character 20. A click on it opens the place.
3. **How did it get there?** `showItem` was called by `renderCart` in line 27.

If several errors appear, begin with the **first**. The others are often only its consequences.

## Network: what came back {#network}

Open the panel and **then** reload the page, because it records only while it is open. Each line is one request:

| Column       | What to look for                                          |
| ------------ | --------------------------------------------------------- |
| Status       | Red lines: `404` wrong address, `500` error on the server |
| Type         | Document, stylesheet, script, picture, `fetch`            |
| Size         | Unnecessarily large files                                 |
| Time         | What keeps the page waiting                               |

A click on a line shows the headers and the response. When data does not appear, this answers the decisive question: did the server send something wrong, or did my code display it wrongly?

## Step by step to the cause {#method}

1. **Reproduce** the problem reliably. What exactly do you have to do?
2. Look at the **console**. Is there an error?
3. Look at the **network**. Did everything arrive?
4. Look at the **elements**. Is the element there, and with which styles?
5. Make **one** assumption and test exactly that one.
6. Change only **one thing** at a time, then reload.

## Common mistakes {#mistakes}

:::mistake[Making changes only in the tools]
They disappear when you reload. If a style is right, copy it into your file.
:::

:::mistake[Looking at an old version]
If your change does not appear, the browser may be showing a saved file. Activate "Disable cache" in the Network panel, or reload with `Ctrl` + `Shift` + `R`.
:::

:::mistake[Pasting unknown code into the console]
Code there has the same rights as you on this page, and can send your data away. Never paste something because a stranger asks you to.
:::

:::mistake[Ignoring the error message]
It usually names the cause and the line. Read it completely before you search for it on the internet.
:::

## Practice {#practice}

::exercise{slug="devtools-log-steps"}

::exercise{slug="devtools-predict-console"}

::exercise{slug="devtools-fix-from-message"}

::exercise{slug="devtools-complete-panels"}

::exercise{slug="devtools-where-to-look"}

::exercise{slug="devtools-slowest-request"}

## Check your knowledge {#check}

::knowledge-check
