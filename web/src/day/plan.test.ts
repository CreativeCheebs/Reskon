import { describe, expect, it } from "vitest";
import { availableText, clock, elapsedNow, loggedOfEstimate, minutesText, parseAvailable, parseDayEnds, parseMinutes, readAvailable, reorderIds, dayFigure, addLineBody, editLineBody, stepIds, unestimatedText } from "./plan";
import type { PlanTotals } from "./types";

const totals = (p: Partial<PlanTotals>): PlanTotals => ({ planned_min: 0, logged_min: 0, unestimated: 0, available_min: null, available_from: null, over: false, reserved_min: 0, unplanned_logged_min: 0, free_min: null, ...p });

describe("planner wording", () => {
  it("words minutes", () => {
    expect(minutesText(90)).toBe("1h 30m");
    expect(minutesText(45)).toBe("45m");
    expect(minutesText(null)).toBe("–");
  });
  it("says not set when there is no available time", () => {
    expect(availableText(totals({}))).toBe("Available time not set");
    expect(availableText(totals({ available_min: 480, available_from: "day" }))).toContain("set for this day");
    expect(availableText(totals({ available_min: 240, available_from: "weekday" }))).toContain("from the weekday");
  });
  it("reads a day-ends time", () => {
    expect(parseDayEnds("22:30")).toBe("22:30");
    expect(parseDayEnds(" 07:00 ")).toBe("07:00");
    expect(parseDayEnds("late")).toBeUndefined();
    expect(parseDayEnds("2230")).toBeUndefined();
    expect(parseDayEnds("24:00")).toBeUndefined();
    expect(parseDayEnds("22:60")).toBeUndefined();
    expect(parseDayEnds("9:30")).toBeUndefined();
    expect(parseDayEnds("00:00")).toBe("00:00");
    expect(parseDayEnds("23:59")).toBe("23:59");
  });
  it("counts tasks with no estimate", () => {
    expect(unestimatedText(0)).toBe("");
    expect(unestimatedText(1)).toBe("1 line has no planned time");
    expect(unestimatedText(3)).toBe("3 lines have no planned time");
  });
  it("shows a task's all-time logged over its estimate", () => {
    expect(loggedOfEstimate({ logged_h: 0.75, estimate_h: 3 })).toBe("45m / 3h");
    expect(loggedOfEstimate({ logged_h: 1, estimate_h: null })).toBe("1h / no estimate");
  });
  it("words a line's day as logged / planned, the same for tasks and events, ticked or not", () => {
    const f = (planned_min: number | null, logged_line_min: number) => dayFigure({ planned_min, logged_day_h: 0, logged_line_min });
    expect(f(240, 0)).toBe("0h / 4h");
    expect(f(180, 60)).toBe("1h / 3h");
    expect(f(null, 60)).toBe("1h / –");
    expect(f(null, 0)).toBe("0h / –");
    expect(dayFigure({ planned_min: 120, logged_day_h: 0.5 })).toBe("30m / 2h");
  });
  it("builds the add and edit bodies", () => {
    expect(addLineBody(5, "Outline", "2h", "Outline")).toEqual({ task_id: 5, planned_min: 120 });
    expect(addLineBody(5, "Outline", "", "Outline part 1")).toEqual({ task_id: 5, title: "Outline part 1" });
    expect(editLineBody({ kind: "task", task_title: "Outline" }, "", "Outline")).toEqual({ planned_min: null, title: "" });
    expect(editLineBody({ kind: "task", task_title: "Outline" }, "45", "Draft")).toEqual({ planned_min: 45, title: "Draft" });
    expect(editLineBody({ kind: "event", task_title: null }, "30", "Meeting")).toEqual({ title: "Meeting", planned_min: 30 });
  });
});

describe("timer clock", () => {
  it("formats", () => {
    expect(clock(5)).toBe("00:05");
    expect(clock(725)).toBe("12:05");
    expect(clock(3723)).toBe("1:02:03");
  });
  it("ticks only while running", () => {
    expect(elapsedNow({ elapsed_s: 60, running: true }, 1000, 11000)).toBe(70);
    expect(elapsedNow({ elapsed_s: 60, running: false }, 1000, 11000)).toBe(60);
    expect(elapsedNow({ elapsed_s: 60, running: true }, 5000, 1000)).toBe(60);
  });
});

describe("ordering", () => {
  it("places an id before another or last", () => {
    expect(reorderIds([1, 2, 3], 3, 1)).toEqual([3, 1, 2]);
    expect(reorderIds([1, 2, 3], 1, null)).toEqual([2, 3, 1]);
    expect(reorderIds([1, 2, 3], 2, 99)).toEqual([1, 3, 2]);
  });
  it("steps one place", () => {
    expect(stepIds([1, 2, 3], 2, -1)).toEqual([2, 1, 3]);
    expect(stepIds([1, 2, 3], 1, -1)).toEqual([1, 2, 3]);
    expect(stepIds([1, 2, 3], 3, 1)).toEqual([1, 2, 3]);
  });
});

describe("available minutes", () => {
  it("blank is not set, 0 is a day off, junk is refused", () => {
    expect(parseAvailable("")).toBeNull();
    expect(parseAvailable("0")).toBe(0);
    expect(parseAvailable("8h")).toBe(480);
    expect(parseAvailable("25h")).toBeUndefined();
    expect(parseAvailable("x")).toBeUndefined();
  });
});

describe("settings and input", () => {
  it("reads only weekdays that are set", () => {
    expect(readAvailable({ mon: 480, tue: "x", foo: 1 })).toEqual({ mon: 480 });
    expect(readAvailable(undefined)).toEqual({});
  });
  it("parses minutes", () => {
    expect(parseMinutes("90")).toBe(90);
    expect(parseMinutes("1h 30m")).toBe(90);
    expect(parseMinutes("2h")).toBe(120);
    expect(parseMinutes("1:15")).toBe(75);
    expect(parseMinutes("45m")).toBe(45);
    expect(parseMinutes("0")).toBeNull();
    expect(parseMinutes("abc")).toBeNull();
    expect(parseMinutes("")).toBeNull();
  });
});
