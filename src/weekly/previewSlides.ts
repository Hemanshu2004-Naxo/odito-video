import type { WeeklySlide } from "./shared";

/**
 * Silent sample slides for Remotion Studio only (`npm run dev`).
 * Real renders always receive slidesWithAudio from weeklyTasksProcessor.
 * Narration is included so the captions can be previewed.
 */
const header = { projectName: "Example Eye Centre", domain: "example.com", weekLabel: "21 Dec – 27 Dec" };

const PAGE = [
  { title: "Make the /about-us/ search listing more clickable (1 of 2)", type: "diy", typeLabel: "Do it yourself", group: "thisWeek", impact: "High", effort: "Low", firstStep: "Open the page in your site editor" },
  { title: "Add alt text to 6 images", type: "auto", typeLabel: "Auto", group: "carried", impact: "Medium", effort: "Low", firstStep: "Preview the suggested alt text" },
  { title: "Fix 4 broken links on /services/", type: "dev", typeLabel: "Developer", group: "thisWeek", impact: "Medium", effort: "Medium", firstStep: "Send the link list to your developer" },
];

const TASKS = [
  "Make the /about-us/ search listing more clickable (1 of 2)",
  "Add alt text to 6 images",
  "Fix 4 broken links on /services/",
];

export const WEEKLY_PREVIEW_SLIDES: WeeklySlide[] = [
  {
    type: "weeklyIntro", audio: "", duration: 9,
    narration: "Here is your weekly plan for Example Eye Centre, for 21 Dec – 27 Dec. Odito picked 3 tasks for this week. You have already finished 2 tasks. Let's go through them.",
    data: {
      ...header,
      counts: { thisWeek: 3, carried: 0, done: 2 },
      progress: { total: 5, done: 2, percent: 40 },
      highlights: [],
      typeCounts: { diy: 1, auto: 1, dev: 1 },
    },
  },
  {
    type: "weeklyTask", audio: "", duration: 11,
    narration: "Task 1 of 3. Make the about us search listing more clickable — part 1 of 2. This page shows up in Google often but few people click it. You can do this one yourself in a few minutes. First step: open the page in your site editor.",
    data: {
      ...header, index: 1, total: 3, group: "thisWeek", page: PAGE, pageStart: 0,
      title: TASKS[0],
      type: "diy", typeLabel: "Do it yourself", statusLabel: "To do", target: "/about-us/", impact: "High", effort: "Low",
      why: "This page shows up in Google often but few people click it. A clearer title and description can bring more visits without new rankings.",
      steps: ["Open the page in your site editor", "Rewrite the title to say what the page offers", "Write a 140–160 character description"],
    },
  },
  {
    type: "weeklyTask", audio: "", duration: 9,
    narration: "Task 2 of 3. Add alt text to 6 images. Search engines and screen readers cannot see these images. Odito can do this one for you. First step: preview the suggested alt text.",
    data: {
      ...header, index: 2, total: 3, group: "carried", page: PAGE, pageStart: 0,
      title: TASKS[1],
      type: "auto", typeLabel: "Auto", statusLabel: "To do", target: "6 images", impact: "Medium", effort: "Low",
      why: "Search engines and screen readers cannot see these images. Short descriptions help both.",
      steps: ["Preview the suggested alt text", "Approve the changes"],
    },
  },
  {
    type: "weeklyTask", audio: "", duration: 9,
    narration: "Task 3 of 3. Fix 4 broken links on services. Broken links send visitors and search engines to dead ends. This one is for your developer. First step: send the link list to your developer.",
    data: {
      ...header, index: 3, total: 3, group: "thisWeek", page: PAGE, pageStart: 0,
      title: TASKS[2],
      type: "dev", typeLabel: "Developer", statusLabel: "To do", target: "/services/", impact: "Medium", effort: "Medium",
      why: "Broken links send visitors and search engines to dead ends.",
      steps: ["Send the link list to your developer", "Replace or remove each broken link"],
    },
  },
  {
    type: "weeklyOutro", audio: "", duration: 11,
    narration: "That's your week: 3 open tasks, and 2 of 5 done so far. Open This week in Odito to see the steps and mark each task done. Odito checks every finished task and shows you the result next week.",
    data: {
      ...header,
      counts: { thisWeek: 3, carried: 0, done: 2 },
      progress: { total: 5, done: 2, percent: 40 },
      remaining: 0, remainingTitles: [],
      openTitles: TASKS,
      doneTitles: ["Reply to 3 new reviews", "Post an update to your Business Profile"],
    },
  },
];
