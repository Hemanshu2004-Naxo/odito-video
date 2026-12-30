/**
 * Weekly Tasks Video — narration script.
 *
 * Pure functions: snapshot in, spoken text out. No I/O.
 * The text is written for TTS, so URLs and paths are turned into words
 * ("/about-us/" -> "your about us page") and every line stays short enough
 * that one slide's audio fits well inside the orchestrator's 60s cap.
 */

const MAX_WHY_CHARS = 260;

/** "/about-us/" -> "about us", "/" -> "" */
function pathWords(path) {
  if (!path || typeof path !== 'string') return '';
  let p = path;
  try { if (/^https?:\/\//i.test(p)) p = new URL(p).pathname; } catch { /* keep as is */ }
  return decodeURIComponent(p)
    .replace(/\.(html?|php|aspx?)$/i, '')
    .split('/')
    .filter(Boolean)
    .pop()
    ?.replace(/[-_]+/g, ' ')
    .trim() || '';
}

/** Spoken form of a task's target ("your about us page", "3 pages", "your Google Business Profile"). */
function spokenTarget(target) {
  if (!target) return '';
  if (/^\d+ /.test(target) || /^“|^"/.test(target) || /Google Business Profile/i.test(target)) {
    return target.replace(/[“”"]/g, '');
  }
  if (target.startsWith('/') || /^https?:\/\//i.test(target)) {
    const words = pathWords(target);
    return words ? `your ${words} page` : 'your homepage';
  }
  return target;
}

/** Make a title speakable: "/blog, /sitemap and /krishna-contact" -> "blog, sitemap and krishna contact". */
function speakable(text) {
  if (!text) return '';
  return String(text)
    .replace(/https?:\/\/\S+/g, '')
    .replace(/(^|[\s(,])\/([\w\-./]*)/g, (_, pre, p) => `${pre}${pathWords('/' + p) || 'homepage'}`)
    .replace(/[*_`#>]/g, '')
    .replace(/\(\s*(\d+)\s+of\s+(\d+)\s*\)/g, '— part $1 of $2')
    .replace(/\s+/g, ' ')
    .trim();
}

/** First one or two sentences, capped. */
function shortWhy(why) {
  // Drop whole sentences that carry a link: "See https://… for more." is not speakable.
  const noLinks = String(why || '').split(/(?<=[.!?])\s+/)
    .filter((s) => !/https?:\/\/|www\./i.test(s))
    .join(' ');
  const clean = speakable(noLinks);
  if (!clean) return '';
  const sentences = clean.match(/[^.!?]+[.!?]+/g) || [clean];
  let out = '';
  for (const s of sentences) {
    if ((out + s).length > MAX_WHY_CHARS) break;
    out += s;
  }
  out = (out || clean.slice(0, MAX_WHY_CHARS)).trim();
  return /[.!?]$/.test(out) ? out : `${out}.`;
}

function lowerFirst(s) {
  return s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

function typePhrase(task) {
  if (task.type === 'auto') return 'Odito can apply this change for you as soon as you approve it.';
  if (task.type === 'dev') return 'This one is technical, so forward it to your developer.';
  if (task.effort === 'Low') return 'You can do this one yourself in a few minutes.';
  return 'This one is for you to do, step by step.';
}

function introNarration(s) {
  const open = s.counts.thisWeek + s.counts.carried;
  const skipped = s.counts.skipped || 0;
  const name = s.projectName || s.domain || 'your website';
  let n = `Here is your weekly plan for ${name}${s.weekLabel ? `, for ${s.weekLabel}` : ''}. `;
  if (open === 0) {
    n += 'There is nothing open this week. ';
  } else {
    n += `Odito picked ${plural(s.counts.thisWeek, 'task')} for this week`;
    n += s.counts.carried ? `, plus ${s.counts.carried} carried over from last week. ` : '. ';
    const quick = s.tasks.filter((t) => t.group !== 'done' && t.impact === 'High' && t.effort === 'Low').length;
    if (quick) n += `${quick === 1 ? 'One of them is a quick win' : `${quick} of them are quick wins`}: high impact, low effort. `;
  }
  if (s.counts.done) n += `You have already finished ${plural(s.counts.done, 'task')}. `;
  if (skipped) n += `${skipped === 1 ? 'One task is' : `${skipped} tasks are`} skipped or snoozed. `;
  n += s.tasks.length ? "Let's go through every task." : 'Great work.';
  return n.trim();
}

function taskNarration(task, index, total) {
  const ordinal = total > 1 ? `Task ${index} of ${total}. ` : '';
  if (task.group === 'done') {
    return `${ordinal}Already done: ${speakable(task.title)}. Odito checks it and shows you the result.`.replace(/\s+/g, ' ').trim();
  }
  if (task.group === 'skipped') {
    const verb = /snooz/i.test(task.statusLabel || '') ? 'snoozed' : 'skipped';
    let s = `${ordinal}You ${verb} this one: ${speakable(task.title)}. `;
    const why = shortWhy(task.why);
    if (why) s += `${why} `;
    s += 'You can bring it back from Skipped and snoozed on This week.';
    return s.replace(/\s+/g, ' ').trim();
  }
  const carried = task.group === 'carried' ? 'Carried over from last week: ' : '';
  let n = `${ordinal}${carried}${speakable(task.title)}. `;
  const where = spokenTarget(task.target);
  if (where && !speakable(task.title).toLowerCase().includes(pathWords(task.target).toLowerCase() || '\u0000')) {
    n += `This is for ${where}. `;
  }
  const why = shortWhy(task.why);
  if (why) n += `${why} `;
  n += `${typePhrase(task)} `;
  if (task.steps?.[0]) n += `First step: ${lowerFirst(speakable(task.steps[0]).replace(/[.!?]+$/, ''))}.`;
  return n.replace(/\s+/g, ' ').trim();
}

function outroNarration(s, shownCount, remaining) {
  const open = s.counts.thisWeek + s.counts.carried;
  let n = '';
  if (remaining > 0) n += `There ${remaining === 1 ? 'is 1 more task' : `are ${remaining} more tasks`} on your board. `;
  if (open > 0) {
    n += `That's your week: ${plural(open, 'open task')}`;
    n += s.progress.total ? `, and ${s.progress.done} of ${s.progress.total} done so far. ` : '. ';
    const hasAuto = s.tasks.some((t) => t.group !== 'done' && t.type === 'auto');
    n += hasAuto
      ? 'Open This week in Odito to approve the automatic fixes and tick off the rest. '
      : 'Open This week in Odito to see the steps and mark each task done. ';
    n += 'Odito checks every finished task and shows you the result next week.';
  } else if (s.progress.total) {
    n += `You finished every task this week — ${s.progress.done} of ${s.progress.total} done. `;
    n += 'Odito will check the results and pick new tasks next week.';
  } else {
    n += 'That\'s your week. Nothing is open right now. ';
    if (s.counts.skipped) n += 'Bring back a skipped task from This week whenever you are ready. ';
    n += 'Odito will pick new tasks next week.';
  }
  return n.replace(/\s+/g, ' ').trim();
}

module.exports = {
  introNarration,
  taskNarration,
  outroNarration,
  spokenTarget,
  speakable,
  shortWhy,
  pathWords,
};
