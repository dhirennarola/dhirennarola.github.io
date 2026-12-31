// Talks to the small Google Apps Script that owns the calendar (gateway/).
export function calendarGateway(url, key, fetcher = (...a) => fetch(...a)) {
  return async (action, data) => {
    const response = await fetcher(url, {
      method: 'POST',
      headers: { 'content-type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ key, action, ...data }),
    });
    if (!response.ok) throw new Error(`Calendar service answered ${response.status}`);
    const answer = await response.json();
    if (answer.error) {
      const error = new Error(`Calendar service: ${answer.error}`);
      error.code = answer.error;
      throw error;
    }
    return answer;
  };
}
