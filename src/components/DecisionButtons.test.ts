import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DecisionButtons, type Decision } from "./DecisionButtons";

// Pending is a state (no decision yet), not a button
const states: Decision[] = ["keep", "skip", "pending"];
const buttons: Decision[] = ["keep", "skip"];

const render = (value: Decision, compact = false) =>
  renderToStaticMarkup(createElement(DecisionButtons, { value, onChange: () => {}, compact }));

const buttonsOf = (value: Decision, compact = false) =>
  render(value, compact).match(/<button.*?<\/button>/g) ?? [];

const textOf = (html: string) => html.replace(/<[^>]+>/g, "");

describe("DecisionButtons", () => {
  it.each(states)("marks only the matching button as pressed when %s", (value) => {
    expect(buttonsOf(value).map((b) => b.includes('aria-pressed="true"'))).toEqual(
      buttons.map((b) => b === value),
    );
  });

  it("has no Pending button", () => {
    expect(buttonsOf("pending").map(textOf)).toEqual(["Keep", "Skip"]);
  });

  it("changes the text of the selected button", () => {
    expect(buttonsOf("keep").map(textOf)).toEqual(["Kept", "Skip"]);
    expect(buttonsOf("skip").map(textOf)).toEqual(["Keep", "Skipped"]);
  });

  it.each([false, true])("gives every button the same 44px size (compact: %s)", (compact) => {
    for (const value of states) {
      for (const button of buttonsOf(value, compact)) {
        expect(button).toContain("h-11"); // 44px
        expect(button).toContain("whitespace-nowrap");
        expect(button).toContain("<svg");
        expect(button).not.toMatch(/scale-|flex-1/);
      }
      expect(render(value, compact)).toContain("grid-cols-2");
    }
  });

  it("selects an option, and clears the decision when the active one is tapped again", () => {
    for (const value of states) {
      const onChange = vi.fn();
      const group = DecisionButtons({ value, onChange }) as ReactElement<{
        children: ReactElement<{ onClick: () => void }>[];
      }>;
      group.props.children.forEach((button) => button.props.onClick());
      expect(onChange.mock.calls.map(([next]) => next)).toEqual(
        buttons.map((tapped) => (tapped === value ? "pending" : tapped)),
      );
    }
  });
});
