# Leave Planner
[简体中文](README.md)
Plan overtime, comp leave, leave, late arrivals and absences on a calendar. Each overtime entry is one half-day credit; only Unused entries can be spent. Both comp leave and leave create a task due on the day, can be cancelled together with that task, and let you recreate the task if you delete it in NextTodo.
Three plugin cards — today, tomorrow and the countdown to your next comp leave — show your leave in phone home-screen widgets, the desktop menu bar panel and desktop widgets, such as "Today Afternoon off!", "Tomorrow No leave" or "4 days to go 😊". Peach Sunshine marks days off, Mint Breeze marks days with none, the countdown changes colour and face by how close it is and names the morning, afternoon or whole day. All follow the app's theme and language.

## How to use

1. After installing, open "Leave Planner" from NextTodo's sidebar (bottom bar "Plugins" on phones). Use the top menu to switch between Calendar, Overtime, Comp Leave, Leave, Late, Absent and Statistics.
2. Log overtime first: date, period (morning/noon/afternoon/evening) and what you did. Unapplied and expired entries cannot be spent.
3. Pick a day on the calendar and tap "Add" in the toolbar to open a pop-over sheet for quick entry. You can also use each page's form, import from a task, or choose "Log as overtime" in a task's context menu.
4. Comp leave and leave are recorded for a morning or afternoon and bound to an available credit. Both create a task due that day (due date only). Cancelling deletes its task and returns the credit; if the task is deleted in NextTodo, the record offers "Create task" to make a new one.
5. One entry per half day: late arrivals and absences are unique per date and half day, and comp leave / leave stay mutually exclusive. Duplicates are blocked with a hint.
6. In Statistics, filter every event by type, status, date range and keyword, and see credit totals. "Archive now" sets Unused and Unapplied entries to Expired; "Clear all events" deletes every record and related task after confirmation and cannot be undone.
7. To see the cards, add the "Plugin card" widget on your phone and pick this plugin, or open the "Plugin card" view in the desktop menu bar panel / desktop widget. The background keeps the cards in sync; they also follow the app's theme, light or dark, and language. If a phone widget still shows the old style after an update, remove and re-add it.

## Permissions

- `read`: read tasks for "Import from task" and to detect when a comp-leave or leave task is deleted.
- `write`: create and delete tasks for comp leave and leave (only tasks owned by this plugin).
