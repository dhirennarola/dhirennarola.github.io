// Booking rules. They match the Calendly page this replaces.
export const rules = {
  title: 'Odoo discovery call (30 min)',
  minutes: 30,
  bufferAfter: 15, // free minutes kept after every call
  step: 30, // how often a start time is offered
  noticeMinutes: 60,
  daysAhead: 20,
  istOffset: 330, // India is UTC+5:30 all year
  // Call hours in India time. 0 is Sunday (closed), 6 is Saturday.
  hours: {
    1: ['14:00', '23:59'],
    2: ['14:00', '23:59'],
    3: ['14:00', '23:59'],
    4: ['14:00', '23:59'],
    5: ['14:00', '23:59'],
    6: ['09:00', '23:59'],
  },
  host: { name: 'Dhiren Narola', email: 'hello@dhirennarola.com' },
  site: 'https://dhirennarola.com',
};
