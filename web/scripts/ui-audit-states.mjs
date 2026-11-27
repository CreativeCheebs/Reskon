export const defaultAppearance = { mode: "classic", style: "terminal", density: "compact", fontSize: 14 };

const desktop = { viewport: { width: 1600, height: 1000 }, isMobile: false, hasTouch: false };
const touch = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const compact = { ...defaultAppearance, mode: "compact" };

export function profiles() {
  const full = [desktop, touch].flatMap(device => [defaultAppearance, compact].map(appearance => ({
    id: `${appearance.mode}-${device.hasTouch ? "touch" : "desktop"}`, appearance, device, scope: "full",
  })));
  const styles = ["quiet", "precision", "warm", "daylight"].flatMap(style => [desktop, touch].map(device => ({
    id: `compact-${style}-${device.hasTouch ? "touch" : "desktop"}`,
    appearance: { ...compact, style }, device, scope: "dashboard",
  })));
  const reflow = {
    id: "compact-comfortable-text16-320", appearance: { ...compact, density: "comfortable", fontSize: 16 },
    device: { ...touch, viewport: { width: 320, height: 844 } }, scope: "reflow",
  };
  const dense = { id: "compact-dense-desktop", appearance: { ...compact, density: "dense" }, device: desktop, scope: "dashboard" };
  return [...full, ...styles, reflow, dense];
}

export const signIn = { id: "sign-in", route: "", label: "Sign in (empty form)" };

const dialog = page => page.getByRole("dialog").last();
const boardCard = page => page.locator('.jb-sortable[role="button"]:visible').first();
const escapeRegExp = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const button = (page, name) => page.getByRole("button", { name: new RegExp(`(?:^| )${escapeRegExp(name)}$`) }).first();

async function shortcut(page, key) {
  await page.keyboard.press(key);
  await dialog(page).waitFor();
}

async function open(page, trigger, result, action = "click") {
  if (!(await trigger.count())) return "The trigger is absent in this profile or test data.";
  if (action === "keyboard") {
    await trigger.focus();
    await page.keyboard.press("Enter");
  } else {
    await trigger.click(action === "context" ? { button: "right" } : {});
  }
  await result.waitFor({ state: "visible", timeout: 4000 });
}

export function inventory(boot, dashboards, user, settingsSections) {
  const views = boot.views.map(view => ({
    id: `view-${view.id}`, route: `#/view/${view.id}`, label: `View ${view.id} (${view.board_state?.timeline ? "timeline" : view.layout})`,
    layout: view.board_state?.timeline ? "timeline" : view.layout,
  }));
  const dashboard = { id: "dashboard", route: "#/dashboard", label: "Default dashboard" };
  const settings = { id: "settings", route: "#/settings", label: "Settings" };
  const pages = [
    dashboard,
    ...dashboards.map(d => ({ id: `dashboard-${d.id}`, route: `#/dashboard/${d.id}`, label: `Dashboard ${d.id}` })),
    ...views,
    { id: "day", route: "#/day", label: "Day", skip: boot.settings.show_day_screen === true ? undefined : "Day is off in this account." },
    ...[["sessions", "Sessions"], ["cycle", "Cycle time"], ["states", "States"], ["inbox", "Inbox"]].map(([id, label]) => ({ id, route: `#/${id}`, label })),
    settings,
    ...settingsSections.map(section => ({
      id: `settings-${section}`, route: `#/settings/${section}`, label: `Settings / ${section}`,
      skip: section === "users" && !user.is_admin ? "People requires an administrator." : undefined,
    })),
  ];
  const board = views.find(v => v.layout === "board");
  const primaryView = views[0];
  const overlays = [
    { id: "global-search", route: dashboard.route, label: "Global search (empty)",
      action: page => shortcut(page, "/") },
    { id: "quick-capture", route: dashboard.route, label: "Quick capture (empty)",
      action: async page => {
        const navigation = page.locator(".ant-layout-sider-zero-width-trigger:visible");
        if (await page.locator(".jb-sider.ant-layout-sider-collapsed").count() && await navigation.count()) {
          await navigation.click();
        }
        return open(page, button(page, "Quick capture"), dialog(page));
      } },
    { id: "inbox-quick-add", route: "#/inbox", label: "Add to inbox (empty)",
      action: page => shortcut(page, "Control+i") },
    { id: "session-log", route: "#/sessions", label: "Log time form (empty)",
      action: page => open(page, button(page, "Log time"), dialog(page)) },
    { id: "session-edit", route: "#/sessions", label: "Existing session form opened with Enter",
      action: page => open(page, page.locator("tr[data-row-key][tabindex='0']:visible").first(), dialog(page), "keyboard") },
    { id: "settings-search", route: settings.route, label: "Settings search results",
      action: async page => {
        await page.getByRole("searchbox", { name: "Search settings" }).or(page.getByRole("textbox", { name: "Search settings" })).first().fill("theme");
        await page.getByRole("heading", { name: "Search results" }).waitFor();
      } },
    { id: "task-detail", route: board?.route, label: "Task detail opened with Enter",
      action: page => open(page, boardCard(page), dialog(page), "keyboard") },
    { id: "task-context", route: board?.route, label: "Task context menu",
      action: page => open(page, boardCard(page), page.locator(".ant-dropdown:visible [role=menu]").last(), "context") },
    { id: "new-task", route: board?.route, label: "New task form (empty)",
      action: page => open(page, page.locator(".jb-col-add:visible").first(), dialog(page)) },
    { id: "view-menu", route: primaryView?.route, label: "View menu",
      action: page => open(page, button(page, "View menu"), page.locator(".ant-dropdown:visible [role=menu]").last()) },
    { id: "view-filter", route: primaryView?.route, label: "View filter settings",
      action: page => open(page, button(page, "Filter"), dialog(page)) },
    { id: "view-card-settings", route: primaryView?.route, label: "View card or column settings",
      action: page => open(page, button(page, primaryView?.layout === "board" ? "Card" : "Columns"), dialog(page)) },
    { id: "view-look", route: primaryView?.route, label: "View icon and background settings",
      action: async page => {
        const menu = button(page, "View menu");
        if (!(await menu.count())) return "The view menu is absent.";
        await menu.click();
        return open(page, page.getByRole("menuitem", { name: /Icon and background/ }).first(), dialog(page));
      } },
    { id: "widget-editor", route: dashboards.find(d => d.widgets?.length) ? `#/dashboard/${dashboards.find(d => d.widgets?.length).id}` : dashboard.route,
      label: "Existing widget editor", action: async page => {
        const edit = button(page, "Edit");
        if (!(await edit.count())) return "Dashboard editing is unavailable at this width.";
        await edit.click();
        return open(page, button(page, "Edit widget"), dialog(page));
      } },
    { id: "widget-add", route: dashboard.route, label: "Add widget editor (empty)", action: async page => {
      const edit = button(page, "Edit");
      if (!(await edit.count())) return "Dashboard editing is unavailable at this width.";
      await edit.click();
      return open(page, button(page, "Add widget"), dialog(page));
    } },
  ].map(state => ({ ...state, skip: state.route ? undefined : "No matching saved view in the test account." }));
  return { all: [...pages, ...overlays], dashboard, reflow: [dashboard, board, settings].filter(Boolean) };
}

export function statesFor(profile, discovered, quick) {
  if (quick) {
    return profile.scope === "full" && !profile.device.hasTouch
      ? [discovered.dashboard, ...discovered.all.filter(state => ["settings-appearance", "quick-capture"].includes(state.id))]
      : [];
  }
  if (profile.scope === "full") return discovered.all;
  if (profile.scope === "dashboard") return [discovered.dashboard];
  return discovered.reflow;
}
