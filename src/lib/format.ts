// The restaurant runs in one timezone; format on the server in that zone so every
// staff screen agrees with the printed receipts (the server itself is UTC).
const TIME_ZONE = "Asia/Jakarta";

const time = new Intl.DateTimeFormat("id-ID", { timeStyle: "short", timeZone: TIME_ZONE });
const dateTime = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: TIME_ZONE,
});

export function formatTime(value: Date): string {
  return time.format(value);
}

export function formatDateTime(value: Date): string {
  return dateTime.format(value);
}
