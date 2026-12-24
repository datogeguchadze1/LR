// @vitest-environment jsdom
import { describe } from "vitest";
import { checkProjects } from "../support/projects";
import { runReact } from "../support/react";

describe("React projects", () => checkProjects("react", runReact));
