/**
 * Booking calendar service for dhirennarola.com.
 * Runs in the Google account that owns the bookings (hello@).
 * It only reads busy times and writes the booking entries. It sends no mail.
 *
 * Set up once: add the Calendar API service, run setup(), then deploy as a
 * web app (Execute as: Me, Who has access: Anyone). See docs/BOOKING.md.
 */
var MAX_PER_EMAIL = 2; // upcoming calls one person can hold
var MAX_PER_DAY = 10; // new bookings a day, against abuse

function setup() {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('BOOKING_KEY')) {
    props.setProperty('BOOKING_KEY', Utilities.getUuid() + Utilities.getUuid());
  }
  Logger.log('Busy times are read from: ' + calendars_().map(function (c) { return c.summary; }).join(', '));
  Logger.log('BOOKING_KEY is in Project Settings > Script properties.');
}

function doPost(e) {
  var answer;
  try {
    var input = JSON.parse(e.postData.contents);
    var key = PropertiesService.getScriptProperties().getProperty('BOOKING_KEY');
    if (!key || input.key !== key) {
      answer = { error: 'key' };
    } else {
      var actions = { busy: busy_, create: create_, get: get_, move: move_, remove: remove_ };
      answer = actions[input.action](input);
    }
  } catch (error) {
    console.error(error.stack || error);
    answer = { error: 'failed' };
  }
  return ContentService.createTextOutput(JSON.stringify(answer)).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Every calendar this account can see, read fresh each time, so a newly
 * shared calendar counts at once. Holidays and birthdays do not block.
 */
function calendars_() {
  return Calendar.CalendarList.list({ maxResults: 250, showHidden: true }).items.filter(function (c) {
    return !/#(holiday|contacts|weather)@/.test(c.id);
  });
}

/** Busy times of every calendar. A calendar that cannot be read stops the booking. */
function busy_(input) {
  var ids = calendars_().map(function (c) { return c.id; });
  var result = Calendar.Freebusy.query({
    timeMin: input.from,
    timeMax: input.to,
    items: ids.map(function (id) { return { id: id }; }),
  });
  var busy = [];
  ids.forEach(function (id) {
    var one = result.calendars[id];
    if (!one || (one.errors && one.errors.length)) {
      throw new Error('Cannot read calendar ' + id);
    }
    one.busy.forEach(function (b) { busy.push([b.start, b.end]); });
  });
  return { busy: busy };
}

function withLock_(work) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    return work();
  } finally {
    lock.releaseLock();
  }
}

function bookings_(filters, extra) {
  var options = { privateExtendedProperty: ['booking=1'].concat(filters), singleEvents: true, maxResults: 250 };
  Object.keys(extra || {}).forEach(function (k) { options[k] = extra[k]; });
  return Calendar.Events.list('primary', options).items || [];
}

function isFree_(input) {
  return busy_({ from: input.start, to: input.bufferEnd }).busy.length === 0;
}

function create_(input) {
  return withLock_(function () {
    if (!isFree_(input)) return { error: 'taken' };
    var now = new Date();
    var mine = bookings_(['role=call', 'email=' + input.email], { timeMin: now.toISOString() });
    if (mine.length >= MAX_PER_EMAIL) return { error: 'limit' };
    var dayAgo = now.getTime() - 24 * 3600 * 1000;
    var recent = bookings_(['role=call'], { updatedMin: new Date(dayAgo).toISOString() }).filter(function (ev) {
      return new Date(ev.created).getTime() > dayAgo;
    });
    if (recent.length >= MAX_PER_DAY) return { error: 'limit' };

    var event = Calendar.Events.insert(
      {
        summary: (input.topic ? input.topic + ': ' : '') + input.name + ' and Dhiren Narola',
        description: input.title + '\n\nCompany: ' + (input.company || '-') + '\nAbout: ' + (input.about || '-') + '\nCame from: ' + (input.source || '-'),
        start: { dateTime: input.start },
        end: { dateTime: input.end },
        attendees: [{ email: input.email, displayName: input.name }],
        conferenceData: {
          createRequest: { requestId: Utilities.getUuid(), conferenceSolutionKey: { type: 'hangoutsMeet' } },
        },
        extendedProperties: {
          private: {
            booking: '1', role: 'call', email: input.email, name: input.name, zone: input.zone,
            company: input.company, about: input.about, source: input.source, topic: input.topic || '', sequence: '0',
          },
        },
      },
      'primary',
      { conferenceDataVersion: 1, sendUpdates: 'none' } // the website sends the only mail
    );
    Calendar.Events.insert(
      {
        summary: 'Buffer after call',
        start: { dateTime: input.end },
        end: { dateTime: input.bufferEnd },
        extendedProperties: { private: { booking: '1', role: 'buffer', parent: event.id } },
      },
      'primary'
    );
    if (!event.hangoutLink) event = Calendar.Events.get('primary', event.id);
    if (!event.hangoutLink) {
      drop_(event.id);
      return { error: 'failed' };
    }
    return view_(event);
  });
}

function view_(event) {
  var p = event.extendedProperties.private;
  return {
    id: event.id,
    uid: event.iCalUID,
    meet: event.hangoutLink,
    start: new Date(event.start.dateTime).toISOString(),
    end: new Date(event.end.dateTime).toISOString(),
    name: p.name,
    email: p.email,
    zone: p.zone,
    company: p.company || '',
    about: p.about || '',
    source: p.source || '',
    topic: p.topic || '',
    sequence: Number(p.sequence),
  };
}

/** Only an upcoming booking made by this service can be read or changed. */
function find_(id) {
  var event;
  try {
    event = Calendar.Events.get('primary', id);
  } catch (error) {
    return null;
  }
  var p = event.extendedProperties && event.extendedProperties.private;
  if (event.status === 'cancelled' || !p || p.booking !== '1' || p.role !== 'call') return null;
  if (new Date(event.end.dateTime) < new Date()) return null;
  return event;
}

function get_(input) {
  var event = find_(input.id);
  return event ? view_(event) : { error: 'gone' };
}

function buffers_(id) {
  return bookings_(['role=buffer', 'parent=' + id]);
}

function move_(input) {
  return withLock_(function () {
    var event = find_(input.id);
    if (!event) return { error: 'gone' };
    if (!isFree_(input)) return { error: 'taken' };
    var p = event.extendedProperties.private;
    p.sequence = String(Number(p.sequence) + 1);
    var moved = Calendar.Events.patch(
      { start: { dateTime: input.start }, end: { dateTime: input.end }, extendedProperties: { private: p } },
      'primary',
      input.id,
      { sendUpdates: 'none' }
    );
    buffers_(input.id).forEach(function (b) {
      Calendar.Events.patch({ start: { dateTime: input.end }, end: { dateTime: input.bufferEnd } }, 'primary', b.id);
    });
    return view_(moved);
  });
}

function drop_(id) {
  buffers_(id).forEach(function (b) { Calendar.Events.remove('primary', b.id); });
  Calendar.Events.remove('primary', id, { sendUpdates: 'none' });
}

function remove_(input) {
  return withLock_(function () {
    var event = find_(input.id);
    if (!event) return { error: 'gone' };
    var gone = view_(event);
    gone.sequence += 1;
    drop_(input.id);
    return gone;
  });
}
