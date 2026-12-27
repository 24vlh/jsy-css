// Integrated examples teach how separate patterns work together. Keep the
// instructions outside the live example and out of its standalone document.
const examples = {
  site: [
    "Give visitors a choice of reading, watching or browsing from one cover.",
    "Follow the article link, then return and pick a station. A short introduction keeps the main action visible even when the image moves below it.",
    "Use one main heading and reserve space for the illustration. Keep the story links usable without the expandable site navigation.",
    "cover masthead cards footer",
  ],
  member: [
    "Show a member what waits since the last visit and lead back to the place where they stopped.",
    "Read the four facts first. Each one leads to its page. Then follow the lesson that comes next, a reply or the live evening.",
    "Start with the thing that was interrupted, then what is new, then other people. Keep one picture card large and the rest small. Without anything new, leave the section out.",
    "overview course previews comments live-events membership",
  ],
  contents: [
    "Help a visitor choose a destination when a menu would get too long.",
    "Scan the groups, look for the current page and follow a station. Each row has a single destination and a separate description.",
    "Group the pages by task. Label each group, connect the descriptions to the links and mark the active page once.",
    "page-directory site-menu",
  ],
  journal: [
    "Lead with one essay and let readers scan the rest of the issue.",
    "Jump to the issue and compare the reading times. Open the field supplement or continue past the letter without signing up.",
    "Combine a panoramic cover with a list of linked stories. Keep the optional invitation after the issue and supply the publication dates in the content.",
    "cover articles reading-journey subscriptions",
  ],
  essay: [
    "Tell a visual story with a sequence of full-width illustrations.",
    "Compare the paddler, the sail and the tug. Each caption gives the reader a different way to judge scale.",
    "Keep illustrations with their captions in the reading order. Place related material after the conclusion.",
    "figures reading related",
  ],
  article: [
    "Keep the place in a long article while exploring a chart, film or citation.",
    "Save a section, follow a reference and use its return link. Try Focus mode to hide secondary navigation, then restore it.",
    "Give each destination a stable ID. Keep reading controls outside the prose, provide text equivalents for charts and keep the transcript beside the video.",
    "document reading figures video sharing",
  ],
  technical: [
    "Connect an explanation, a worked calculation and a chart.",
    "Locate the missing reading, compare the code files and check the mean. Follow the links between the explanation and its evidence.",
    "Use headings as fragment targets. Preserve whitespace in code and give the chart a table so readers can verify the calculation.",
    "document code trends tables",
  ],
  gallery: [
    "Let visitors move between a searchable collection, short films and full-size prints.",
    "Select a station, then open a print. Close it and check which image control receives focus.",
    "Use separate labelled regions for each collection. Keep captions and image destinations in the HTML and load the example scripts for filtering and viewing.",
    "directory playlist images site-menu",
  ],
  practice: [
    "Let learners check answers, retry and review the reasoning.",
    "Try a partial answer before selecting every correct statement. Review the cards after the questions.",
    "Keep one form per question and bind feedback to the answer it explains. The sample includes answers in the HTML. A host that needs private grading must keep them off the page.",
    "single-choice multiple-choice answer-cards progress",
  ],
  "reading-room": [
    "Offer optional ways to watch, follow or contribute after reading.",
    "Compare the letter with the club, then draft a note. Leave any invitation without completing the others.",
    "Keep each invitation self-contained and label the commitment. Previewing a draft or an edition creates no account and sends no message.",
    "invitations subscriptions contributions",
  ],
  series: [
    "Bring somebody back into a series at the part where they stopped.",
    "Read the state of each part, then go on with part 3. The last part has no link yet and says when it appears.",
    "Put the next step into the first button and say how far the person is. Give every part the same row, with its state in words. A part that is not out yet stays plain text.",
    "cover articles progress people",
  ],
  film: [
    "Show one film with everything that belongs to it.",
    "Play the film or read its transcript, then open the part before it. Write a comment and choose what happens to it.",
    "Let the player come first and keep the list of the series beside it. The transcript, the facts and the sources stay on the page when the film does not play.",
    "video playlist comments related",
  ],
  account: [
    "Let a person look after their name, their messages and the ways to sign in.",
    "Change a setting and watch the bar for saving appear. Discard brings back what was saved.",
    "Keep what waits for Save in one form and what works at once outside it. Name the device on every way to sign in. Put leaving at the end, in plain words.",
    "settings people sign-in confirmation",
  ],
  writing: [
    "Write an article and see beside it what is missing before it appears.",
    "Send it without a summary. The browser leads to the empty field. Write one and send it again.",
    "Give the text most of the width and put the open steps, the summary and the people beside it. One button hands the article on. A step that waits for the writer has its own sign.",
    "editor list-details progress people",
  ],
  publishing: [
    "Show what needs an answer, what is on its way and which day it appears.",
    "Look at the first list, then add an article to the plan. The month shows it on its day.",
    "Begin with the one thing that waits for the person. Say in words who has each article now. The lists share their columns, so states and days stand below each other.",
    "records status calendar",
  ],
  moderation: [
    "Answer comments one after the other and take an answer back.",
    "Publish the first comment, then refuse the second with a reason. Undo brings the last one back in its place.",
    "Show why each comment waits, above its words. Every comment is a form of its own, so it also works without a script. The focus goes on to the next comment, and the person who wrote it gets the reason.",
    "comments status dialogs data-states",
  ],
  coast: [
    "Help readers find a place by its name, location or landmark.",
    "Filter the collection and switch layouts. Open a place from the remaining matches.",
    "Use one set of destinations for the overview and collection. Keep an unfiltered list available before the optional search runs.",
    "overview place-collections detail-pages",
  ],
  route: [
    "Turn an ordered route into stops a visitor can explore separately.",
    "Compare the itinerary with the visit history. A stop gives its position along the route, while a visit identifies one occasion.",
    "Use an ordered list for stops and a separate chronological list for visits. Keep each place link independent of the order.",
    "route-cards itinerary visits",
  ],
  logbook: [
    "Link a return visit to a specific entry, even on a day with several visits.",
    "Follow an entry to its time and location. Compare it with the next entry for the same place.",
    "Use a unique fragment for every visit and a machine-readable time. Link place names back to their shared detail pages.",
    "visits reading detail-pages",
  ],
  equipment: [
    "Help someone compare a product and assemble a kit.",
    "Show only the differences, then change the recorder and add an accessory. Check the weight of the selection.",
    "Keep the specifications readable without filters. Use one choice group for the recorder and independent checkboxes for extras. The host supplies compatible options and weights.",
    "products specifications comparisons kits",
  ],
  desktop: [
    "Inspect a resource and review a proposed change without losing the selection.",
    "Choose an environment, inspect its storage and review a memory change. Cancel to return to the draft.",
    "Combine a persistent shell with a list and inspector. Keep the active item separate from checked items. All resources are fictional and the controls affect only this page.",
    "shells list-details capacity plan explorer",
  ],
  panel: [
    "Investigate a delayed report and follow a change through a device panel.",
    "Filter for delayed stations and follow a curve. Check report history before reviewing a schedule change.",
    "Keep the target and report time visible. Separate live observations from proposals and results. The example runs locally with simulated devices and permissions.",
    "health trends history device-operations plan",
  ],
  rounds: [
    "Plan an ordered set of visits and check the departure details together.",
    "Move a stop, choose a date and preview the round. Edit the order again to see the old preview expire.",
    "Keep the order and date controls in one draft. Regenerate the summary after each edit and announce changes without taking focus away from the task.",
    "reorder date-time notifications",
  ],
  desk: [
    "Select records across filters and check what will enter a report.",
    "Add delayed stations, filter for online stations and choose another. Review the report to see which hidden selections remain.",
    "Use stable record identifiers for the whole selection. Preview the actual set before acting on it. No report leaves this example.",
    "menus filters records guided-forms",
  ],
  profile: [
    "Compare the facts about a place with its chart and related reading.",
    "Follow the chart link, read the explanation and open a related page. The other chart examples use this same layout.",
    "Use the shared detail layout with a labelled facts list, a figure and links for further reading. The station supplies the values and destinations.",
    "detail-pages place figures",
  ],
  "video-profile": [
    "Show a change over time alongside the facts for one place.",
    "Compare the chart with the film. Read the transcript without playing the clip and try the neighbouring place.",
    "Use the shared detail layout with a captioned player and transcript. Keep the chart and its explanation available if playback fails.",
    "detail-pages place video",
  ],
};

export function walkthrough(id, pages, code) {
  const [purpose, tryIt, build, topics] = examples[id];
  const related = topics.split(" ").map((slug) => {
    if (!Object.hasOwn(pages, slug)) throw new Error(`Unknown pattern ${slug}`);
    return `<a href="./${slug}.html">${pages[slug]}</a>`;
  });
  return {
    purpose,
    guide: `<article class="jsy-manual jsy-manual__body guide-build">
    <h2>How it works</h2>
    <p>${purpose}</p><p>${tryIt}</p>
    <h2>Build this page</h2>
    <p>${build}</p>
    <nav class="jsy-cluster" aria-label="Build with these patterns">${related.join("\n")}</nav>
    ${code}
  </article>`,
  };
}
