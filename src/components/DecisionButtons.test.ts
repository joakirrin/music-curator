import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DecisionButtons, type Decision } from "./DecisionButtons";

const states: Decision[] = ["keep", "skip", "pending"];

const render = (value: Decision) =>
  renderToStaticMarkup(createElement(DecisionButtons, { value, onChange: () => {} }));

const buttonsOf = (value: Decision) =>
  render(value).match(/<button.*?<\/button>/g) ?? [];

const textOf = (html: string) => html.replace(/<[^>]+>/g, "");

describe("DecisionButtons (BUG-004)", () => {
  it.each(states)("marks only %s as pressed", (value) => {
    expect(buttonsOf(value).map((b) => b.includes('aria-pressed="true"'))).toEqual(
      states.map((s) => s === value),
    );
  });

  it("changes the text of the selected button", () => {
    expect(buttonsOf("keep").map(textOf)).toEqual(["Kept", "Skip", "Pending"]);
    expect(buttonsOf("skip").map(textOf)).toEqual(["Keep", "Skipped", "Pending"]);
  });

  it.each(states)("gives every button the same size classes when %s is selected", (value) => {
    for (const button of buttonsOf(value)) {
      expect(button).toContain("h-11"); // 44px
      expect(button).toContain("whitespace-nowrap");
      expect(button).toContain("<svg");
      expect(button).not.toMatch(/scale-|flex-1/);
    }
    expect(render(value)).toContain("grid-cols-3");
  });

  it("selects an option, and returns to pending when the active one is tapped again", () => {
    for (const value of states) {
      const onChange = vi.fn();
      const group = DecisionButtons({ value, onChange }) as ReactElement<{
        children: ReactElement<{ onClick: () => void }>[];
      }>;
      group.props.children.forEach((button) => button.props.onClick());
      expect(onChange.mock.calls.map(([next]) => next)).toEqual(
        states.map((tapped) => (tapped === value ? "pending" : tapped)),
      );
    }
  });
});
