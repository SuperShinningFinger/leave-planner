# Leave Planner
[简体中文](README.md)
Plan overtime, comp leave, leave, late arrivals and absences on a calendar. Each overtime entry is one half-day credit; only Unused entries can be spent. Both comp leave and leave create a task due on the day, can be cancelled together with that task, and let you recreate the task if you delete it in NextTodo. Expired credits can be archived in one tap.

## Features

- A calendar marks overtime, comp leave, leave, late arrivals and absences in five colours; tap a day for its records. Late arrivals and absences are also recorded for a morning or afternoon.
- Overtime stores a date, a morning/noon/afternoon/evening period and what you did, with five statuses.
- Unapplied and expired credits never appear in the picker; Archive now sets Unused and Unapplied entries to Expired.
- One entry per slot: overtime allows one entry per date and period (a day has four periods), late arrival and absence each allow one per date and half day, and comp leave / leave stay mutually exclusive per date and half day. Duplicates are blocked with a hint.
- Cancelling comp leave or leave deletes its task and returns the overtime credit to Available. If that task is deleted in NextTodo, the record shows "Create task" to make a new one with the same title and due date.
- Comp leave and leave are recorded for a morning or afternoon and bound to an available overtime entry. Both create a task due that day, titled like "December 16 Wednesday morning comp leave" or "December 16 Wednesday afternoon leave". Only a due date is set, with no start date.
- Day records use the same controls as each menu page: overtime shows Apply / Edit status / Delete when unused, with status picked in a popup exactly as on the overtime page; leave, late arrivals and absences can be edited in place (date, period, note), and leave can switch its overtime credit with the task updated accordingly. Edits still enforce the one-entry-per-half-day rule and reject conflicts as a whole.
- Pick a day on the calendar, then tap "Add" in the calendar toolbar to open a pop-over sheet for overtime, comp leave, leave, a late arrival or an absence (it starts on the selected day; you can change the date or import from a task inside the sheet). A successful add closes the sheet; the close button, the backdrop or Esc also closes it.
- Comp leave, leave, late arrivals and absences each have their own plugin page. Overtime forms and the calendar quick-add can import from a chosen task; a task's context menu also offers "Log as overtime" to fill date, period and note automatically.
- With no available credit, comp leave and leave show an empty-state hint instead of failing.
- Statistics now live in the planner page as its own "Statistics" menu item: filter every event by type, status, date range and keyword, with credit totals. A "Clear all events" button deletes every overtime, comp leave, leave, late and absence record together with their tasks after confirmation; this cannot be undone.

## Use

1. Run `npm install` and `npm run build` to make `dist/plugin.zip`.
2. In NextTodo, open Settings → Plugins → Add plugin → Install from file and choose the package.
3. For development, run `npm run dev` and turn on developer mode in Settings → Plugins on the web or desktop app. Pages reload automatically; after changing `plugin.json`, build and install the package again.

See the [plugin guide](https://juniexd.github.io/NextTodo/en/guide/plugins) for details.
