function escapeField(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/\r\n?|\n/g, "\\n").replace(/([;,])/g, "\\$1");
}

// RFC 5545 content lines are limited in UTF-8 octets, including the continuation space.
function fold(line: string) {
  const enc = new TextEncoder();
  let result = "", width = 0;
  for (const ch of line) {
    const n = enc.encode(ch).length;
    if (width + n > 75) { result += "\r\n "; width = 1; }
    result += ch;
    width += n;
  }
  return result;
}

export function meeting(title: string, brief: string, url: string, now = new Date()) {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g,"").replace(/\.\d+Z$/, "Z");
  const start = new Date(now.getTime() + 9 * 3600000);
  start.setUTCDate(start.getUTCDate() + 7);
  start.setUTCHours(1,0,0,0); // 10:00 Asia/Seoul
  return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//AI Split Radar//Weekly//KO",
    "BEGIN:VEVENT", "UID:" + crypto.randomUUID() + "@split-radar", "DTSTAMP:" + stamp(now),
    "DTSTART:" + stamp(start), "DURATION:PT15M", "SUMMARY:" + escapeField(title),
    "DESCRIPTION:" + escapeField(brief), "URL:" + url, "END:VEVENT", "END:VCALENDAR"
  ].map(fold).join("\r\n") + "\r\n";
}
