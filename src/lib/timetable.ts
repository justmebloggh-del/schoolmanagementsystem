// Fixed timetable shape — periods per day and school days are a developer
// constant, not an admin-editable setting (schools vary widely on bell
// schedules; editing this file is the intended way to customize it).

export const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export const WEEKDAYS = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
] as const;
