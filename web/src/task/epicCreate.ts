// "Create epic" in the epic picker of the task panel and the board's Add box.
import { api } from "../api";
import { today } from "../format";
import type { Task } from "../types";

/** The value of the picker's extra "Create" option. */
export const CREATE_EPIC = -1;

/**
 * The title to offer "Create epic" for: the typed text, trimmed, when it is
 * not empty and no epic already has exactly that title (ignoring case).
 * Null when nothing should be offered.
 */
export function epicToCreate(typed: string, epics: { title: string }[]): string | null {
  const t = typed.trim();
  if (!t) return null;
  const lower = t.toLowerCase();
  return epics.some((e) => e.title.trim().toLowerCase() === lower) ? null : t;
}

/** Make an epic in an area: the first of the picker's two calls (create it,
 *  then link it). The caller refreshes the epic list and links the result. */
export function postEpic(title: string, areaId: number): Promise<Task> {
  return api.post<Task>("/tasks", { title, type: "epic", area_id: areaId, today: today() });
}
