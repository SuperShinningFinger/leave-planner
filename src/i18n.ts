export type Lang = "zh" | "en";

export function currentLang(): Lang {
  return nt.context.language === "en" ? "en" : "zh";
}

export interface Words {
  appTitle: string;
  appSubtitle: string;
  tabCalendar: string;
  tabOvertime: string;
  tabComp: string;
  tabLeave: string;
  tabLate: string;
  tabAbsent: string;
  tabStats: string;
  viewLabel: string;
  quickTitle: string;
  quickTitleFor: (date: string) => string;
  quickOpen: string;
  quickClose: string;
  quickOvertime: string;
  quickComp: string;
  quickLeave: string;
  quickLate: string;
  quickAbsent: string;
  quickAdd: string;
  quickDate: string;
  quickSlot: string;
  quickImport: string;
  prevMonth: string;
  nextMonth: string;
  thisMonth: string;
  monthLabel: (year: number, month: number) => string;
  weekdays: string[];
  weekdaysShort: string[];
  legend: string;
  eventOvertime: string;
  eventComp: string;
  eventLeave: string;
  eventLate: string;
  eventAbsent: string;
  dayTitle: string;
  noDayEvents: string;
  overtimeSection: string;
  overtimeHint: string;
  overtimeSlotTaken: (slot: string) => string;
  overtimeDate: string;
  overtimeSlot: string;
  overtimeNote: string;
  overtimeNotePh: string;
  overtimeAdd: string;
  overtimeImport: string;
  overtimeList: string;
  overtimeEmpty: string;
  halfCredits: string;
  usageSection: string;
  usageSectionComp: string;
  usageSectionLeave: string;
  usageType: string;
  usageComp: string;
  usageLeave: string;
  usageDate: string;
  usageSlot: string;
  usageOvertime: string;
  usageOvertimePh: string;
  usageNote: string;
  usageNotePh: string;
  usageAdd: string;
  usageAddComp: string;
  usageAddLeave: string;
  usageList: string;
  usageListComp: string;
  usageListLeave: string;
  usageEmpty: string;
  usageNoAvailable: string;
  usageSlotTaken: (slot: string) => string;
  lateSection: string;
  lateDate: string;
  lateSlot: string;
  lateNote: string;
  lateNotePh: string;
  lateSlotTaken: (slot: string) => string;
  lateAdd: string;
  lateList: string;
  lateEmpty: string;
  absentSection: string;
  absentDate: string;
  absentSlot: string;
  absentNote: string;
  absentNotePh: string;
  absentSlotTaken: (slot: string) => string;
  absentAdd: string;
  absentList: string;
  absentEmpty: string;
  archive: string;
  archiveAsk: (count: number) => string;
  archiveNone: string;
  archived: (count: number) => string;
  statusApply: string;
  statusEdit: string;
  statusAsk: string;
  edit: string;
  editTitle: (label: string) => string;
  editDate: string;
  editSlot: string;
  editNote: string;
  editStatus: string;
  editOvertime: string;
  editSave: string;
  editCancel: string;
  remove: string;
  removeAsk: (what: string) => string;
  openTask: string;
  cancel: string;
  cancelAsk: string;
  cancelled: string;
  cancelLeave: string;
  cancelLeaveAsk: string;
  cancelledLeave: string;
  recreateTask: string;
  taskDeleted: string;
  taskRecreated: string;
  taskExists: string;
  taskImported: string;
  taskNotFound: string;
  taskNoDate: string;
  saved: string;
  deleted: string;
  cannotDeleteUsed: string;
  conflict: string;
  statusUnapplied: string;
  statusUnused: string;
  statusCompUsed: string;
  statusLeaveUsed: string;
  statusExpired: string;
  slotMorning: string;
  slotNoon: string;
  slotAfternoon: string;
  slotEvening: string;
  halfAm: string;
  halfPm: string;
  taskDescription: (detail: string) => string;
  statsTitle: string;
  statsSubtitle: string;
  summary: string;
  sumAvailable: string;
  sumUnapplied: string;
  sumExpired: string;
  sumOvertime: string;
  sumComp: string;
  sumLeave: string;
  sumLate: string;
  sumAbsent: string;
  sumUsed: string;
  filterType: string;
  filterStatus: string;
  filterFrom: string;
  filterTo: string;
  filterKeyword: string;
  filterKeywordPh: string;
  filterAll: string;
  filterAllStatus: string;
  filterClear: string;
  filterNote: string;
  clearAll: string;
  clearAllAsk: string;
  clearedAll: string;
  statsListTitle: string;
  statsEmpty: string;
  statsCount: (count: number) => string;
  pickDate: string;
  dateSet: (date: string) => string;
  cardTitle: string;
  cardToday: string;
  cardTomorrow: string;
  cardCompAm: string;
  cardCompPm: string;
  cardCompAll: string;
  cardNoComp: string;
  cardShortAm: string;
  cardShortPm: string;
  cardShortAll: string;
  cardShortNone: string;
  cardValueAm: string;
  cardValuePm: string;
  cardValueAll: string;
  cardValueNone: string;
  cardSummary: (today: string, tomorrow: string) => string;
  cardCountdown: string;
  cardCountdownLabel: string;
  cardCountdownNone: string;
  cardCountdownNoneFull: string;
  cardCountdownMessage: (date: string, days: number, emoji: string) => string;
  cardCountdownShort: (date: string, days: number, emoji: string) => string;
  cardCountdownFull: (date: string, days: number, emoji: string) => string;
  cardSlotAm: string;
  cardSlotPm: string;
  cardSlotAll: string;
  cardCountdownSlotFull: (date: string, days: number, emoji: string, slot: string) => string;
  cardCountdownSlotValue: (days: number, emoji: string, slot: string) => string;
}

const zh: Words = {
  appTitle: "调休编排",
  appSubtitle: "半天为单位：登记加班、调休、请假、迟到与旷工，调休和请假自动生成待办",
  tabCalendar: "日历",
  tabOvertime: "加班",
  tabComp: "调休",
  tabLeave: "请假",
  tabLate: "迟到",
  tabAbsent: "旷工",
  tabStats: "统计",
  viewLabel: "切换视图",
  quickTitle: "当天快捷登记",
  quickTitleFor: (date) => `快捷登记 · ${date}`,
  quickOpen: "登记",
  quickClose: "关闭",
  quickOvertime: "加班",
  quickComp: "调休",
  quickLeave: "请假",
  quickLate: "迟到",
  quickAbsent: "旷工",
  quickAdd: "登记到选中日期",
  quickImport: "从待办导入",
  prevMonth: "上个月",
  nextMonth: "下个月",
  thisMonth: "本月",
  monthLabel: (year, month) => `${year}年${month}月`,
  weekdays: ["一", "二", "三", "四", "五", "六", "日"],
  weekdaysShort: ["一", "二", "三", "四", "五", "六", "日"],
  legend: "图例",
  eventOvertime: "加班",
  eventComp: "调休",
  eventLeave: "请假",
  eventLate: "迟到",
  eventAbsent: "旷工",
  dayTitle: "当日记录",
  quickDate: "日期",
  quickSlot: "时段",
  noDayEvents: "这天还没有记录",
  overtimeSection: "登记加班",
  overtimeHint: "每条加班算一个半天额度，同一天的同一时段只能登记一次。",
  overtimeSlotTaken: (slot) => `这天${slot}已经登记过加班，请选择其他时段或日期`,
  overtimeDate: "加班日期",
  overtimeSlot: "加班时段",
  overtimeNote: "加班事项",
  overtimeNotePh: "例如：临时值班、赶报表",
  overtimeAdd: "登记加班",
  overtimeImport: "从待办导入加班",
  overtimeList: "加班记录",
  overtimeEmpty: "还没有加班记录",
  halfCredits: "个半天额度",
  usageSection: "登记调休 / 请假",
  usageSectionComp: "登记调休",
  usageSectionLeave: "登记请假",
  usageType: "类型",
  usageComp: "调休",
  usageLeave: "请假",
  usageDate: "日期",
  usageSlot: "时段",
  usageOvertime: "使用的加班项",
  usageOvertimePh: "请选择可用的加班",
  usageNote: "事项说明",
  usageNotePh: "可选，例如：家中有事",
  usageAdd: "登记",
  usageAddComp: "登记调休",
  usageAddLeave: "登记请假",
  usageList: "调休 / 请假记录",
  usageListComp: "调休记录",
  usageListLeave: "请假记录",
  usageEmpty: "这里还没有记录",
  usageNoAvailable: "没有可用的加班额度，请先登记并把状态改为未使用",
  usageSlotTaken: (slot) => `这个${slot}已经有调休或请假记录，请选择另一个半天`,
  lateSection: "登记迟到",
  lateDate: "迟到日期",
  lateSlot: "迟到时段",
  lateNote: "说明",
  lateNotePh: "可选，例如：地铁延误",
  lateSlotTaken: (slot) => `这天${slot}已经登记过迟到，请选择另一个半天或日期`,
  lateAdd: "登记迟到",
  lateList: "迟到记录",
  lateEmpty: "还没有迟到记录",
  absentSection: "登记旷工",
  absentDate: "旷工日期",
  absentSlot: "旷工时段",
  absentNote: "说明",
  absentNotePh: "可选，例如：无故缺勤",
  absentSlotTaken: (slot) => `这天${slot}已经登记过旷工，请选择另一个半天或日期`,
  absentAdd: "登记旷工",
  absentList: "旷工记录",
  absentEmpty: "还没有旷工记录",
  archive: "一键归档",
  archiveAsk: (count) => `将 ${count} 条未使用或未申请的加班设为已失效？`,
  archiveNone: "没有需要归档的加班",
  archived: (count) => `已归档 ${count} 条加班`,
  statusApply: "标记已申请",
  statusEdit: "改状态",
  statusAsk: "选择加班状态",
  edit: "编辑",
  editTitle: (label) => `编辑${label}`,
  editDate: "日期",
  editSlot: "时段",
  editNote: "事项",
  editStatus: "加班状态",
  editOvertime: "使用的加班",
  editSave: "保存修改",
  editCancel: "取消编辑",
  remove: "删除",
  removeAsk: (what) => `确定删除这条${what}记录？`,
  openTask: "打开事项",
  cancel: "取消调休",
  cancelAsk: "取消这条调休？对应待办会一并删除，已使用的加班额度将恢复可用。",
  cancelled: "已取消调休",
  cancelLeave: "取消请假",
  cancelLeaveAsk: "取消这条请假？对应待办会一并删除，已使用的加班额度将恢复可用。",
  cancelledLeave: "已取消请假",
  recreateTask: "新建待办",
  taskDeleted: "待办已删除",
  taskRecreated: "已新建待办",
  taskExists: "待办已存在",
  taskImported: "已从待办填入加班信息",
  taskNotFound: "没有找到这个待办",
  taskNoDate: "待办里没有可用日期，已用当前日期",
  saved: "已保存",
  deleted: "已删除",
  cannotDeleteUsed: "已用于调休或请假，不能删除",
  conflict: "这条加班已被使用或失效，请重新选择",
  statusUnapplied: "未申请",
  statusUnused: "未使用",
  statusCompUsed: "调休使用",
  statusLeaveUsed: "请假使用",
  statusExpired: "已失效",
  slotMorning: "上午",
  slotNoon: "中午",
  slotAfternoon: "下午",
  slotEvening: "晚上",
  halfAm: "上午",
  halfPm: "下午",
  taskDescription: (detail) => `对应加班：${detail}`,
  statsTitle: "调休统计",
  statsSubtitle: "按类型、状态、日期和关键词筛选所有记录",
  summary: "汇总",
  sumAvailable: "可用额度",
  sumUnapplied: "未申请",
  sumExpired: "已失效",
  sumOvertime: "加班",
  sumComp: "调休",
  sumLeave: "请假",
  sumLate: "迟到",
  sumAbsent: "旷工",
  sumUsed: "已使用",
  filterType: "事件类型",
  filterStatus: "加班状态",
  filterFrom: "开始日期",
  filterTo: "结束日期",
  filterKeyword: "关键词",
  filterKeywordPh: "搜索事项、时段、状态",
  filterAll: "全部",
  filterAllStatus: "全部状态",
  filterClear: "清除筛选",
  filterNote: "状态筛选只对加班记录生效",
  clearAll: "清空事件列表",
  clearAllAsk: "确定清空全部加班、调休、请假、迟到与旷工记录？相关的调休、请假待办也会一并删除，此操作不可恢复。",
  clearedAll: "已清空全部事件记录",
  statsListTitle: "事件列表",
  statsEmpty: "没有符合条件的记录",
  statsCount: (count) => `共 ${count} 条记录`,
  pickDate: "选择日期",
  dateSet: (date) => `已选：${date}`,
  cardTitle: "调休速览",
  cardToday: "今天",
  cardTomorrow: "明天",
  cardCompAm: "上午调休啦",
  cardCompPm: "下午调休啦",
  cardCompAll: "全天调休啦",
  cardNoComp: "暂无调休",
  cardShortAm: "上午调休",
  cardShortPm: "下午调休",
  cardShortAll: "全天调休",
  cardShortNone: "暂无调休",
  cardValueAm: "上午调休",
  cardValuePm: "下午调休",
  cardValueAll: "全天调休",
  cardValueNone: "暂无调休",
  cardSummary: (today, tomorrow) => `${today}；${tomorrow}`,
  cardCountdown: "倒计时",
  cardCountdownLabel: "距离下次调休",
  cardCountdownNone: "暂无安排 😴",
  cardCountdownNoneFull: "暂无下次调休安排 😴",
  cardCountdownMessage: (date, days, emoji) => days === 0 ? `${date} · 就是今天 ${emoji}` : `${date} · 还有${days}天 ${emoji}`,
  cardCountdownShort: (date, days, emoji) => days === 0 ? `今天 ${emoji}` : `${date} 还有${days}天${emoji}`,
  cardCountdownFull: (date, days, emoji) => days === 0
    ? `距离下次调休（${date}）就是今天${emoji}`
    : `距离下次调休（${date}）还有${days}天${emoji}`,
  cardSlotAm: "上午",
  cardSlotPm: "下午",
  cardSlotAll: "全天",
  cardCountdownSlotFull: (date, days, emoji, slot) => days === 0
    ? `距离下次调休（${date}）就是今天，${slot}调休${emoji}`
    : `距离下次调休（${date}）还有${days}天，${slot}调休${emoji}`,
  cardCountdownSlotValue: (days, emoji, slot) => days === 0
    ? `今天 ${slot} ${emoji}`
    : `还有${days}天 ${slot} ${emoji}`,
};

const en: Words = {
  appTitle: "Leave Planner",
  appSubtitle: "Track overtime, comp leave, leave, late and absent days in half-day units; comp leave and leave create tasks",
  tabCalendar: "Calendar",
  tabOvertime: "Overtime",
  tabComp: "Comp leave",
  tabLeave: "Leave",
  tabLate: "Late",
  tabAbsent: "Absent",
  tabStats: "Statistics",
  viewLabel: "Switch view",
  quickTitle: "Quick add for this day",
  quickTitleFor: (date) => `Quick add · ${date}`,
  quickOpen: "Add",
  quickClose: "Close",
  quickOvertime: "Overtime",
  quickComp: "Comp leave",
  quickLeave: "Leave",
  quickLate: "Late",
  quickAbsent: "Absent",
  quickAdd: "Add on selected day",
  quickImport: "Import from task",
  prevMonth: "Previous month",
  nextMonth: "Next month",
  thisMonth: "This month",
  monthLabel: (year, month) => `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][month - 1]} ${year}`,
  weekdays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
  weekdaysShort: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  legend: "Legend",
  eventOvertime: "Overtime",
  eventComp: "Comp leave",
  eventLeave: "Leave",
  eventLate: "Late",
  eventAbsent: "Absent",
  dayTitle: "On this day",
  quickDate: "Date",
  quickSlot: "Period",
  noDayEvents: "Nothing recorded on this day",
  overtimeSection: "Add overtime",
  overtimeHint: "Each entry is one half-day credit; only one entry per date and period.",
  overtimeSlotTaken: (slot) => `${slot} is already logged as overtime on this day. Pick another period or date.`,
  overtimeDate: "Overtime date",
  overtimeSlot: "Period",
  overtimeNote: "What you did",
  overtimeNotePh: "e.g. on call, deadline report",
  overtimeAdd: "Add overtime",
  overtimeImport: "Import overtime from task",
  overtimeList: "Overtime entries",
  overtimeEmpty: "No overtime recorded yet",
  halfCredits: "half-day credits",
  usageSection: "Add comp leave / leave",
  usageSectionComp: "Add comp leave",
  usageSectionLeave: "Add leave",
  usageType: "Type",
  usageComp: "Comp leave",
  usageLeave: "Leave",
  usageDate: "Date",
  usageSlot: "Period",
  usageOvertime: "Overtime used",
  usageOvertimePh: "Pick an available overtime entry",
  usageNote: "Note",
  usageNotePh: "Optional, e.g. family matter",
  usageAdd: "Add",
  usageAddComp: "Add comp leave",
  usageAddLeave: "Add leave",
  usageList: "Comp leave / leave entries",
  usageListComp: "Comp leave entries",
  usageListLeave: "Leave entries",
  usageEmpty: "Nothing recorded here yet",
  usageNoAvailable: "No available credit. Add overtime and set it to Unused first.",
  usageSlotTaken: (slot) => `This ${slot} already has comp leave or leave. Pick the other half day.`,
  lateSection: "Add late arrival",
  lateDate: "Late date",
  lateSlot: "Late period",
  lateNote: "Note",
  lateNotePh: "Optional, e.g. train delay",
  lateSlotTaken: (slot) => `${slot} is already logged as late on this day. Pick the other half day or another date.`,
  lateAdd: "Add late arrival",
  lateList: "Late arrivals",
  lateEmpty: "No late arrival recorded yet",
  absentSection: "Add absence",
  absentDate: "Absence date",
  absentSlot: "Absence period",
  absentNote: "Note",
  absentNotePh: "Optional, e.g. unexcused absence",
  absentSlotTaken: (slot) => `${slot} is already logged as absent on this day. Pick the other half day or another date.`,
  absentAdd: "Add absence",
  absentList: "Absences",
  absentEmpty: "No absence recorded yet",
  archive: "Archive now",
  archiveAsk: (count) => `Set ${count} unused or unapplied overtime entries to Expired?`,
  archiveNone: "Nothing to archive",
  archived: (count) => `Archived ${count} entries`,
  statusApply: "Mark applied",
  statusEdit: "Change status",
  statusAsk: "Choose overtime status",
  edit: "Edit",
  editTitle: (label) => `Edit ${label}`,
  editDate: "Date",
  editSlot: "Period",
  editNote: "Note",
  editStatus: "Overtime status",
  editOvertime: "Overtime used",
  editSave: "Save changes",
  editCancel: "Cancel edit",
  remove: "Delete",
  removeAsk: (what) => `Delete this ${what} entry?`,
  openTask: "Open task",
  cancel: "Cancel comp leave",
  cancelAsk: "Cancel this comp leave? Its task will be deleted and the overtime credit will be available again.",
  cancelled: "Comp leave cancelled",
  cancelLeave: "Cancel leave",
  cancelLeaveAsk: "Cancel this leave? Its task will be deleted and the overtime credit will be available again.",
  cancelledLeave: "Leave cancelled",
  recreateTask: "Create task",
  taskDeleted: "Task deleted",
  taskRecreated: "Task created",
  taskExists: "The task already exists",
  taskImported: "Overtime details filled from the task",
  taskNotFound: "The task could not be found",
  taskNoDate: "The task has no usable date, so today was used",
  saved: "Saved",
  deleted: "Deleted",
  cannotDeleteUsed: "Already used for comp leave or leave; cannot delete",
  conflict: "That overtime entry was used or expired; please pick another",
  statusUnapplied: "Unapplied",
  statusUnused: "Unused",
  statusCompUsed: "Used for comp leave",
  statusLeaveUsed: "Used for leave",
  statusExpired: "Expired",
  slotMorning: "Morning",
  slotNoon: "Noon",
  slotAfternoon: "Afternoon",
  slotEvening: "Evening",
  halfAm: "morning",
  halfPm: "afternoon",
  taskDescription: (detail) => `Overtime: ${detail}`,
  statsTitle: "Leave statistics",
  statsSubtitle: "Filter every record by type, status, date and keyword",
  summary: "Summary",
  sumAvailable: "Available",
  sumUnapplied: "Unapplied",
  sumExpired: "Expired",
  sumOvertime: "Overtime",
  sumComp: "Comp leave",
  sumLeave: "Leave",
  sumLate: "Late",
  sumAbsent: "Absent",
  sumUsed: "Used",
  filterType: "Event type",
  filterStatus: "Overtime status",
  filterFrom: "From",
  filterTo: "To",
  filterKeyword: "Keyword",
  filterKeywordPh: "Search note, period, status",
  filterAll: "All",
  filterAllStatus: "All statuses",
  filterClear: "Clear filters",
  filterNote: "Status filter applies to overtime entries only",
  clearAll: "Clear all events",
  clearAllAsk: "Delete all overtime, comp leave, leave, late and absence records? Their comp-leave and leave tasks will also be removed. This cannot be undone.",
  clearedAll: "All event records cleared",
  statsListTitle: "Events",
  statsEmpty: "No matching records",
  statsCount: (count) => `${count} records`,
  pickDate: "Pick a date",
  dateSet: (date) => `Picked: ${date}`,
  cardTitle: "Comp Leave",
  cardToday: "Today",
  cardTomorrow: "Tomorrow",
  cardCompAm: "Morning comp leave!",
  cardCompPm: "Afternoon comp leave!",
  cardCompAll: "All-day comp leave!",
  cardNoComp: "No comp leave",
  cardShortAm: "AM off",
  cardShortPm: "PM off",
  cardShortAll: "Day off",
  cardShortNone: "No leave",
  cardValueAm: "AM off",
  cardValuePm: "PM off",
  cardValueAll: "All day off",
  cardValueNone: "No leave",
  cardSummary: (today, tomorrow) => `${today} · ${tomorrow}`,
  cardCountdown: "Countdown",
  cardCountdownLabel: "Next off",
  cardCountdownNone: "None yet 😴",
  cardCountdownNoneFull: "No upcoming comp leave 😴",
  cardCountdownMessage: (date, days, emoji) => days === 0 ? `${date} · Today ${emoji}` : `${date} · ${days}d to go ${emoji}`,
  cardCountdownShort: (date, days, emoji) => days === 0 ? `Today ${emoji}` : `${date} ${days}d ${emoji}`,
  cardCountdownFull: (date, days, emoji) => days === 0
    ? `Comp leave today (${date}) ${emoji}`
    : `${days} days to comp leave (${date}) ${emoji}`,
  cardSlotAm: "AM",
  cardSlotPm: "PM",
  cardSlotAll: "All day",
  cardCountdownSlotFull: (date, days, emoji, slot) => days === 0
    ? `Comp leave today (${date}), ${slot} ${emoji}`
    : `Comp leave in ${days} days (${date}), ${slot} ${emoji}`,
  cardCountdownSlotValue: (days, emoji, slot) => days === 0
    ? `Today ${slot} ${emoji}`
    : `${days}d ${slot} ${emoji}`,
};

export function words(lang: Lang = currentLang()): Words {
  return lang === "en" ? en : zh;
}
