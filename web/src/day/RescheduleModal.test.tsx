import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RescheduleModal } from "./RescheduleModal";
import type { DayItem } from "./types";

const patch = vi.fn();
vi.mock("../api", () => ({ api: { patch: (...a: unknown[]) => patch(...a) } }));

const item = {
  id: 9,
  day: "2026-11-18",
  title: "Write outline",
} as DayItem;

describe("RescheduleModal", () => {
  it("moves the line with one tap on Tomorrow, Day after or Next week", async () => {
    const onDone = vi.fn();
    const onClose = vi.fn();
    render(<RescheduleModal item={item} onDone={onDone} onClose={onClose} />);
    await userEvent.click(screen.getByRole("button", { name: "Tomorrow" }));
    await waitFor(() => expect(patch).toHaveBeenCalledWith("/day-items/9", { day: "2026-11-19" }));
    expect(onDone).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it("offers Day after and Next week from the line's own day", async () => {
    const onDone = vi.fn();
    const onClose = vi.fn();
    render(<RescheduleModal item={item} onDone={onDone} onClose={onClose} />);
    await userEvent.click(screen.getByRole("button", { name: "Next week" }));
    await waitFor(() => expect(patch).toHaveBeenCalledWith("/day-items/9", { day: "2026-11-25" }));
    expect(onDone).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });
});
