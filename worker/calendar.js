// Talks to the small Google Apps Script that owns the calendar (gateway/).
// These only read, so asking twice can never book or remove anything twice.
const READ_ONLY = ['busy', 'get'];

export function calendarGateway(url, key, fetcher = (...a) => fetch(...a)) {
  const ask = async (action, data) => {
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

  return async (action, data) => {
    try {
      return await ask(action, data);
    } catch (error) {
      // A call to Google is dropped now and then. A clear answer (with a code) is final.
      if (error.code || !READ_ONLY.includes(action)) throw error;
      console.error(`Calendar ${action} failed, asking once more:`, error.message);
      return ask(action, data);
    }
  };
}
