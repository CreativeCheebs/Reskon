import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { useChartAnim } from "./Charts";

function Probe() {
  return <span>{useChartAnim() ? "moving" : "static"}</span>;
}

describe("useChartAnim", () => {
  it("keeps charts static with no theme around (tests, and any un-themed host)", () => {
    render(<Probe />);
    expect(screen.getByText("static")).toBeInTheDocument();
  });
});
