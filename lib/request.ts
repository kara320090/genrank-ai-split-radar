// One delayed retry for short bursts only. A daily quota cannot be solved by retrying.
export async function requestData(url: string, signal: AbortSignal, notify: (message: string) => void) {
  const response = await fetch(url, {signal});
  if (response.status !== 429 && response.status !== 503) return response;
  const body = await response.clone().json().catch(() => null);
  if (body?.code === "QUOTA_EXCEEDED") return response;
  const seconds = Math.ceil(Number(response.headers.get("retry-after")) || 60);
  if (seconds > 90 || seconds < 0) return response;
  notify("요청이 몰려 " + seconds + "초 후 자동으로 다시 시도합니다.");
  await new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const timer = setTimeout(resolve, seconds * 1000 + 500);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    }, {once:true});
  });
  notify("");
  return fetch(url, {signal});
}
