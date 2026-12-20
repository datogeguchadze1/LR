// React and Testing Library for the exercise sandbox. copy-vendor.mjs bundles this
// file into public/vendor/react/kit.js; the content tests import it directly.
import * as React from "react";
import * as ReactDOM from "react-dom";
import * as ReactDOMClient from "react-dom/client";
import * as jsxRuntime from "react/jsx-runtime";
import * as testing from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as next from "../src/features/runner/next-sim.ts";

/** What `import ... from "name"` gives in an exercise. */
export const modules = {
  react: React,
  "react-dom": ReactDOM,
  "react-dom/client": ReactDOMClient,
  "react/jsx-runtime": jsxRuntime,
  "codecraft/next": next,
  "@testing-library/react": testing,
  "@testing-library/user-event": { default: userEvent, userEvent },
};

globalThis.__reactKit = { modules };
