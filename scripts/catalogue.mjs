import { profiles } from "./places.mjs";

function topic(id, title, icon, label = title) {
  return { id, title, icon, label };
}

function group(name, entries, anchor = `topic-${name.toLowerCase().replaceAll(" ", "-")}`) {
  return { name, anchor, entries };
}

// Stable file names are independent of the labels readers see in the guide.
const reference = [
  group("Foundations", [
    topic(
      "index",
      "One clear look",
      "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
      "Overview",
    ),
    topic("start", "Getting started", "M5 3l15 9-15 9Z"),
    topic("choose", "Which part do I need?", "M4 6h6l4 6h6M4 18h6l4-6m3-3 3 3-3 3", "Which part?"),
    topic(
      "your-part",
      "What your application does",
      "M3 4h18v7H3zM3 15h8v5H3zM15 15h6v5h-6z",
      "Your part",
    ),
    topic("colour", "Colour", "M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13Z"),
    topic("own-theme", "Your own theme colour", "M4 20 14 10m2-6 4 4-3 3-4-4ZM3 21l1-4 3 3Z"),
    topic(
      "typography",
      "Typography",
      "M1 19 6.5 5 12 19M3 14h7m5-4q6-2 6 2v7m0-5q-7-1-7 2.5c0 3 4 3.5 7 .3",
    ),
    topic("spacing", "Spacing", "M2 7 12 2 22 7 12 12 2 7Zm0 5 10 5 10-5M2 17l10 5 10-5"),
    topic("layout", "Layout", "M2 3h20v18H2zM10 3v18"),
    topic(
      "accessibility",
      "Accessibility",
      "M12 2a2 2 0 1 1 0 4 2 2 0 1 1 0-4ZM3 8q9 3 18 0m-9 2v4l-4 8m4-8 4 8",
    ),
    topic("motion", "Motion", "M3 8h9M3 12h6M3 16h9M13 5l7 7-7 7"),
  ]),
  group("Actions and icons", [
    topic("buttons", "Buttons", "M3 6h18v12H3zM8 12h8"),
    topic(
      "links",
      "Links",
      "M10 14l4-4M7 11 5 13a4.25 4.25 0 0 0 6 6l3-3M17 13l2-2a4.25 4.25 0 0 0-6-6l-3 3",
    ),
    topic(
      "icons",
      "Icons",
      "M12 3l2.8 5.7L21 10l-4.5 4.4 1 6.3L12 18l-5.5 2.7 1-6.3L3 10l6.2-1.3Z",
    ),
  ]),
  group("Forms and input", [
    topic("fields", "Fields", "M4 6h16v12H4zM8 9v6m4-3h4"),
    topic("choices", "Choices", "M3 3h18v18H3zM7 12l3 3 7-7"),
    topic(
      "searchable-selection",
      "Searchable selection",
      "M14 9a5 5 0 1 1-10 0 5 5 0 0 1 10 0m-1 4 5 5m-14 2h7M17 5l2 2 2-2",
    ),
    topic("tag-field", "Tag field", "M2 6h20v12H2zM5 9h6v6H5zM13 9h4v6h-4zM19 9v6"),
    topic("segmented", "Segmented selection", "M2 6h20v12H2zM9 6v12m6-12v12"),
    topic("chips", "Chips", "M8 6h8a6 6 0 0 1 0 12H8A6 6 0 0 1 8 6zm5 4 4 4m0-4-4 4M6 12h3"),
    topic(
      "switches",
      "Switches",
      "M9 5h6a7 7 0 0 1 0 14H9A7 7 0 0 1 9 5ZM15 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
    ),
    topic("settings", "Settings rows", "M3 4h18v16H3zM3 12h18M6 8h6M6 16h6M16 8h2M16 16h2"),
    topic("quantities", "Quantities", "M2 5h20v14H2zM5 12h4m6 0h4m-2-2v4"),
    topic(
      "date-time",
      "Date and time",
      "M7 3v4m9-4v4M3 10h18m-12 10H3V5h18v5m-5 4v3l2 1m3-1a5 5 0 1 1-10 0 5 5 0 1 1 10 0",
    ),
    topic(
      "calendar",
      "Calendar",
      "M3 5h18v16H3zM3 10h18M8 2v5m8-5v5M7 14h2m3 0h2m3 0h1M7 18h2m3 0h2",
    ),
    topic("files", "Files", "M5 2h9l5 5v15H5zM14 2v6h5M9 12h6m-6 4h6"),
    topic("uploads", "Uploads", "M12 16V4m-5 5 5-5 5 5M3 15v6h18v-6"),
    topic(
      "inspection",
      "Document inspection",
      "M14 21H4V3h10l5 5v3M14 3v5h5M18 18l4 4M19 15a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
    ),
    topic("reorder", "Reorder items", "M3 6h10M3 12h8M3 18h10M18 4v16m-3-13 3-3 3 3m-6 10 3 3 3-3"),
    topic("editor", "Text editor", "M3 3h18v18H3zM3 8h18M7 12h10M7 16h6"),
    topic("guided-forms", "Guided forms", "M4 5h16v14H4zM8 9h8M8 14h4m2-2 2 2-2 2"),
  ]),
  group("Status and feedback", [
    topic(
      "status",
      "Status and badges",
      "M5 5a2 2 0 1 0 .1 0M5 15a2 2 0 1 0 .1 0M11 7h10M11 17h10",
    ),
    topic(
      "small-text",
      "Small text parts",
      "M3 7h9M3 12h6M3 17h8M18 4a4 4 0 1 1 0 8 4 4 0 1 1 0-8ZM15 17h6",
    ),
    topic("people", "People", "M12 3a4.5 4.5 0 1 1 0 9 4.5 4.5 0 1 1 0-9ZM4 21q0-6 8-6t8 6"),
    topic("progress", "Progress and loading", "M2 8h20v8H2zM6 11v2m4-2v2m4-2v2"),
    topic("notices", "Notices", "M12 3 2 21h20ZM12 10v4m0 3v.2"),
    topic(
      "notifications",
      "Notifications",
      "M6 10a6 6 0 1 1 12 0v4l2 3H4l2-3zM10 20q2 2 4 0M12 2v2",
    ),
  ]),
  group("Panels and menus", [
    topic("disclosures", "Disclosures", "M3 5h11M3 12h11M3 19h11M17 10l3 3 3-3"),
    topic("tabs", "Tabs", "M2 5h7v4h13v11H2ZM12 5h3m3 0h3"),
    topic("dialogs", "Dialogs", "M3 4h18v16H3zM3 9h18m-8 7h4"),
    topic("drawers", "Drawers", "M3 4h18v16H3zM14 4v16m3-12h1m-1 4h1"),
    topic("confirmation", "Confirmation", "M3 4h18v16H3zM12 7.5v5M12 15v.2M8 17.5h8"),
    topic("tooltips", "Tooltips", "M3 4h18v11H10l-5 5v-5H3zM8 9h8"),
    topic("popovers", "Popovers", "M3 8V4h18v12h-4M2 11h12v10H2zM5 15h6m-6 3h3"),
    topic("menus", "Command menus", "M3 4h18v16H3zM7 8h7M7 12h4m5-2 2 2-2 2M7 16h6"),
  ]),
  group("Search", [
    topic("search", "Search and commands", "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6M7 10h6"),
    topic(
      "search-results",
      "Search results",
      "M3 4h11M3 8h7M3 14h11M3 18h7M21 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 10l2 2",
    ),
  ]),
  group("Tables and filters", [
    topic("metrics", "Metrics and details", "M3 19V9h4v10zM10 19V4h4v15zM17 19v-7h4v7z"),
    topic("tables", "Tables", "M3 4h18v16H3zM3 9h18M3 14h18M10 9v11"),
    topic("records", "Sorting and paging", "M2 5h12M2 11h9M2 17h6M18 5v14m-4-4 4 4 4-4"),
    topic(
      "table-selection",
      "Table selection",
      "M3 4h18v10H3zM3 9h18M6 6.5h1M6 11.5h1M5 17h14v4H5zM8 19h3m3 0h2",
    ),
    topic("filters", "Filter bar", "M3 5h18l-7 8v6l-4 2v-8z"),
    topic("load-more", "Load more", "M4 4h16M4 9h16M8 14h8v5H8zM12 15v3m-1-1 1 1 1-1"),
    topic("data-states", "Data states", "M21 12a9 9 0 1 1-9-9M12 7v5l4 2M17 4h.3M21 8h.3"),
  ]),
  group("App layout", [
    topic("shells", "Application shells", "M3 4h18v16H3zM3 9h18M9 9v11"),
    topic(
      "navigation",
      "Navigation and tools",
      "M3 5h7m3-2 2 2-2 2m5-2h3M3 12h18v8H3ZM8 12v8m5-8v8",
    ),
    topic("panes", "Workspace with panes", "M2 4h20v16H2zM8 4v16M16 4v16M4 8h2m12 0h2"),
    topic("panel-layout", "List with side panel", "M2 4h20v16H2zM15 4v16M5 9h7m-7 4h7"),
    topic("list-details", "List and details", "M2 4h7v16H2zM15 4h7v16h-7zM12 9v6"),
  ]),
  group("Developer tools", [
    topic("developer", "Developer interfaces", "M3 4h18v16H3zM3 9h18M9 9v11M6 6.5h1m2 0h1"),
    topic("manual", "Manual layout", "M4 3h16v18H4zM7 7h10M7 10h10v5H7zM7 18h6"),
    topic("project", "Project browser", "M3 5h7l2 3h9v12H3zM3 11h18M8 15h4"),
    topic("installation", "Installation manual", "M3 4h18v16H3zM7 8l4 4-4 4m6 0h4"),
    topic(
      "tool-reference",
      "Tool reference",
      "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M6 9h2m8 0h2",
    ),
  ]),
  group("Desktop tools", [
    topic("launcher", "App launcher", "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM17.5 14v7M14 17.5h7"),
    topic(
      "record-inspector",
      "Record inspector",
      "M3 4h18v16H3zM10 4v16M6 9h1m-1 4h1m6-4h5m-5 4h3",
    ),
    topic("setup-manager", "Setup and recovery", "M3 5h18v12H3zM12 17v4M7 21h10M8 11l3 3 5-6"),
    topic("project-disks", "Project disks", "M3 14l3-10h12l3 10v6H3zM3 14h18M6 17h1m3 0h1"),
  ]),
  group("Administration", [
    topic(
      "administration",
      "Workspace administration",
      "M3 4h18v16H3zM3 9h18M10 9v11m3-7h5m-5 3h3",
    ),
    topic("activity-reports", "Activity reports", "M6 3h12v18H6zM9 7h6m-6 4h6m-6 4h3"),
  ]),
  group("Monitoring", [
    topic("device-operations", "Device operations", "M3 4h18v6H3zM3 14h18v6H3zM7 7h1m-1 10h1"),
    topic("health", "Health and connection", "M2 12h5l3-9 4 18 3-9h5"),
    topic("capacity", "Capacity", "M3 7h18v10H3zM7 10v4m4-4v4m4-4v4"),
    topic("charts", "Charts", "M3 3v18h18M7 21v-7h3v7m2 0V8h3v13m2 0v-9h3v9"),
    topic("trends", "Trends and sparklines", "M3 3v17h18M6 15l4-5 4 2 7-8"),
    topic("days", "Strip of days", "M4 20v-7m4 7v-7m4 7V4m4 16v-7m4 7v-7"),
    topic(
      "history",
      "Activity and logs",
      "M7 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm0 14a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM5 7v10M11 5h10M11 19h10",
    ),
    topic("live-logs", "Live logs", "M3 4h18v16H3zM6 8l3 3-3 3m6 1h5"),
  ]),
  group("Change and recovery", [
    topic("changes", "Change comparison", "M3 4h7v16H3zM14 4h7v16h-7zM5 9h3m8 5h3"),
    topic(
      "dependencies",
      "Dependencies",
      "M8 3h8v5H8zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4",
    ),
    topic("plan", "Guided operations", "m3 6 2 2 4-5M12 6h9M3 12l2 2 4-5M12 12h9M4 19h3m5 0h9"),
    topic("collection", "Collections", "M3 5h7l2 3h9v12H3zM3 10h18"),
    topic("versions", "Version history", "M3 5v6h6M3 11a9 9 0 1 1 2 7M12 7v5l4 2"),
    topic("explorer", "Resource explorer", "M3 4h18v16H3zM10 4v16M6 8h1m-1 4h1m6-4h5m-5 4h4"),
    topic("transfers", "Transfer recovery", "M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4"),
  ]),
  group("Cards and media", [
    topic("cards", "Cards", "M3 4h18v16H3zM3 12h18M7 16h6"),
    topic(
      "directory",
      "Searchable directory",
      "M3 4h6v6H3zM3 14h6v6H3zM13 5h8m-8 4h5m-5 6h8m-8 4h5",
    ),
    topic("carousel", "Card carousel", "M6 5h12v14H6zM2 7v10M22 7v10"),
    topic(
      "responsive-images",
      "Responsive images",
      "M2 5h13v14H2zM18 8h4v11h-4zM2 16l4-4 4 4 2-2 3 3",
    ),
    topic("figures", "Media figures", "M3 4h18v12H3zM3 14l6-6 7 8M3 20h12M16 8h1"),
    topic(
      "images",
      "Image galleries",
      "M3 4h18v9H3zM3 11l5-4 5 6M3 17h4v3H3zM10 17h4v3h-4zM17 17h4v3h-4z",
    ),
    topic(
      "picture-strip",
      "Picture strip",
      "M3 3h18v10H3zM3 17h5v4H3zM10 17h5v4h-5zM17 17h4v4h-4z",
    ),
    topic(
      "picture-spots",
      "Pictures with places",
      "M2 4h20v16H2zM8 8a2 2 0 1 0 .1 0M13 13h6v4h-6z",
    ),
    topic("scene", "Words on a picture", "M2 4h20v16H2zM5 13h9M5 16h6M15 8a2 2 0 1 0 .1 0"),
    topic("media-library", "Media library", "M2 3h9v8H2zM13 3h9v8h-9zM2 13h9v8H2zM15 17l2 2 4-4"),
    topic("video", "Video player", "M2 4h20v16H2zM10 8l6 4-6 4z"),
    topic("playlist", "Video playlist", "M3 5h17M3 11h10M3 17h8M16 12l6 4-6 4z"),
    topic("theatre", "Film theatre", "M2 4h20v14H2zM9 8l6 3-6 3zM7 21h10"),
    topic("embeds", "Embedded media", "M3 4h18v16H3zM8 9l-3 3 3 3M16 9l3 3-3 3M13 8l-2 8"),
    topic("previews", "Card previews", "M3 3h14v11H3zM8 6l4 2.5L8 11zM7 18h14V8M7 21h8"),
  ]),
  group("Reading", [
    topic("reading", "Long-form reading", "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"),
    topic("document", "Document navigation", "M3 4h18v16H3zM9 4v16M12 8h6M12 12h6M12 16h3"),
    topic("reading-journey", "Reading journey", "M3 4h12v16H3zM6 8h6M6 12h4M18 9l4 3-4 3z"),
    topic(
      "course",
      "Course outline",
      "M8 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM4 12l2 2 3-4M8 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM12 5h9m-9 7h9m-9 7h9",
    ),
    topic("code", "Code excerpts", "m7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16"),
    topic(
      "qr-code",
      "QR codes",
      "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 20h2m2-2h2v2",
    ),
  ]),
  group("Site navigation", [
    topic("masthead", "Site headers", "M3 4h18v16H3zM3 10h18M6 7h1M13 7h1m3 0h1"),
    topic(
      "site-menu",
      "Full-screen navigation",
      "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    ),
    topic("breadcrumbs", "Breadcrumbs", "M2 12h3m2-3 3 3-3 3m5-3h2m2-3 3 3-3 3m5-3h1"),
    topic(
      "page-directory",
      "Page directories",
      "M3 4h18M3 10h11m3 0h4M3 16h11m3 0h4M3 22h11m3 0h4",
    ),
    topic("footer", "Site footers", "M3 4h18v16H3zM3 13h18M6 16.5h3m3 0h1m3 0h2"),
    topic("page-changes", "Page changes", "M3 4h18v16H3zM3 8h11M8 14h8m-3-3 3 3-3 3"),
    topic("consent", "Consent", "M12 2 4 5v6c0 5 3 9 8 11 5-2 8-6 8-11V5zM8 12l3 3 5-6"),
  ]),
  group("Publishing", [
    topic("cover", "Publication covers", "M3 3h18v18H3zM3 12h10v9M6 15h4M6 18h2M13 14l5-6 3 4"),
    topic("featured", "Featured content", "M3 4h11v11H3zM3 19h11M17 5h4M17 9h4M17 15h4M17 19h3"),
    topic("articles", "Article lists", "M3 4h6v6H3zM12 5h9M12 9h6M3 14h6v6H3zM12 15h9M12 19h6"),
    topic("related", "Related reading", "M3 4h18M3 9h8v8H3zM14 9h7v8h-7zM3 20h6m5 0h5"),
  ]),
  group("Places and routes", [
    topic("detail-pages", "Detail pages", "M3 3h18v18H3zM3 12h18M12 12v9M7 7h5"),
    topic(
      "place",
      "Place summaries",
      "M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM9 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0",
    ),
    topic("overview", "At a glance", "M3 4v6m4-5h14M7 9h8M3 14v6m4-5h14m-14 4h8"),
    topic(
      "place-collections",
      "Place collections",
      "m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16",
    ),
    topic("route-cards", "Route cards", "M3 5h18v14H3zM10 5v14m3-10h5m-5 5h3"),
    topic(
      "itinerary",
      "Numbered stops",
      "M8 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm0 14a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM6 7v10M11 5h10M11 19h10",
    ),
    topic("visits", "Visit history", "M3 5h18v16H3zM3 10h18M8 2v6m8-6v6M7 15h4"),
  ]),
  group("Engagement", [
    topic("actions", "Calls to action", "M3 5h18v14H3zM7 12h10m-3-3 3 3-3 3"),
    topic("sharing", "Sharing and channels", "M12 15V3m-5 5 5-5 5 5M5 12v9h14v-9"),
    topic("invitations", "Film invitations", "M3 4h18v16H3zM10 8l6 4-6 4z"),
    topic(
      "live-events",
      "Live events",
      "M12 10v4M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14",
    ),
    topic("subscriptions", "Subscriptions and membership", "M2 5h20v14H2zm0 0 10 8 10-8"),
    topic("contributions", "Contributions", "m4 16 13-13 4 4-13 13-5 1zm10-10 4 4M13 21h8"),
  ]),
  group("People and membership", [
    topic("short-forms", "Short forms", "M2 8h13v8H2zM18 8h4v8h-4zM5 12h5"),
    topic("sign-in", "Signing in", "M10 4h10v16H10M2 12h11m-4-4 4 4-4 4"),
    topic("comments", "Comments", "M3 4h18v12H10l-5 4v-4H3zM7 8h10M7 12h6"),
    topic("inbox", "Notification list", "M4 17h16l-2-3V9a6 6 0 1 0-12 0v5zM10 20q2 3 4 0"),
    topic(
      "activity-log",
      "Activity entries",
      "M6 4a2 2 0 1 1 0 4 2 2 0 1 1 0-4ZM6 16a2 2 0 1 1 0 4 2 2 0 1 1 0-4ZM6 8v8M11 6h10M11 18h4m1 0h5",
    ),
    topic("membership", "Plans and access", "M3 5h8v14H3zM13 5h8v14h-8zM5 9h4m6 0h4m-4 4h4"),
    topic("choice-table", "Choice table", "M3 4h18v16H3zM3 9h18M9 4v16M12 14l1.5 1.5L17 12"),
  ]),
  group("Product selection", [
    topic("products", "Product summaries", "m3 7 9-5 9 5v10l-9 5-9-5zm0 0 9 5 9-5m-9 5v10M8 5l9 5"),
    topic("specifications", "Specifications", "M3 5h3m4 0h11M3 12h3m4 0h11M3 19h3m4 0h11"),
    topic("comparisons", "Model comparison", "M3 4h18v16H3zM9 4v16m6-16v16M3 10h18M3 15h18"),
    topic("kits", "Kit builder", "M3 7h18v14H3zM8 7V3h8v4M3 13h18m-9-2v4"),
  ]),
  group("Questions", [
    topic(
      "single-choice",
      "Single choice",
      "M10 6a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM10 18a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM14 6h8m-8 12h8M5 6h2",
    ),
    topic("multiple-choice", "Multiple choice", "m3 6 2 2 5-5M3 16l2 2 5-5M14 6h7m-7 10h7"),
    topic("answer-cards", "Answer cards", "M2 5h20v14H2zm14 0v3m0 3v2m0 3v3M6 10h6m-6 4h3"),
  ]),
];

const examples = [
  group("Website examples", [
    topic(
      "site",
      "Coastal field notes",
      "M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0ZM3 12h18M12 3q-8 9 0 18 8-9 0-18",
      "Website home",
    ),
    topic(
      "member",
      "A member's home",
      "M12 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8M4 21v-2q0-5 5-5h6q5 0 5 5v2",
      "Home of a member",
    ),
    topic("contents", "Field guide directory", "M4 5h16M4 12h16M4 19h16", "Site directory"),
    topic("journal", "Coastal journal", "M4 3h16v18H4zM8 3v18M11 7h6M11 11h4", "Magazine home"),
    topic(
      "essay",
      "How big is the bay?",
      "M3 3h18v10H3zM3 12l5-5 5 6M3 17h18M3 21h12",
      "Illustrated essay",
    ),
    topic("article", "Article", "M5 2h10l5 5v15H5zM14 2v6h6", "Reading an article"),
    topic(
      "technical",
      "Technical guide",
      "M4 3h16v18H4zM10 9l-3 3 3 3M14 9l3 3-3 3",
      "Technical tutorial",
    ),
    topic(
      "gallery",
      "Gallery",
      "M2 4h20v16H2ZM2 17l6-6 6 6 3-3 5 5M16 7a1.5 1.5 0 1 1 0 3 1.5 1.5 0 1 1 0-3Z",
      "Media gallery",
    ),
    topic(
      "series",
      "The long tide",
      "M4 8h16v13H4zM6 5h12M8 2h8M10 11.5v6l5-3z",
      "Series of films",
    ),
    topic("film", "Two unequal tides", "M3 4h18v16H3zM10 8.5v7l6-3.5z", "Page of a film"),
    topic("practice", "Tide chart practice", "M3 4v16h18M6 14q3-14 7-5t8-2", "Interactive quiz"),
    topic(
      "reading-room",
      "The reading room",
      "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
      "Membership page",
    ),
  ]),
  group("Journey examples", [
    topic(
      "coast",
      "Six stations along the coast",
      "M3 6h18M3 12h18M3 18h18M8 3v18",
      "Place directory",
    ),
    topic(
      "route",
      "From lighthouse to bridge",
      "M4 5h12a4 4 0 1 1 0 8H8a3 3 0 1 0 0 6h12M6 3 3 5l3 2M17 16l3 3-3 3",
      "Route itinerary",
    ),
    topic("logbook", "Coastal logbook", "M4 3h16v18H4zM8 3v18m3-13h6m-6 4h6m-6 4h4", "Visit log"),
    topic(
      "equipment",
      "Field recording kit",
      "M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10a7 7 0 0 0 14 0m-7 7v5m-4 0h8",
      "Product comparison",
    ),
  ]),
  group("App examples", [
    topic("desktop", "Desktop manager", "M2 4h20v13H2zM12 17v4M7 21h10"),
    topic(
      "panel",
      "Control panel",
      "M2 6h6m6 0h8M2 18h10m6 0h4M8 6a3 3 0 1 1 6 0 3 3 0 1 1-6 0ZM12 18a3 3 0 1 1 6 0 3 3 0 1 1-6 0Z",
    ),
    topic("rounds", "Station rounds", "M6 4h12v16H6zM9 8h6m-6 4h6m-6 4h3", "Field checklist"),
    topic("desk", "Report desk", "M5 3h10l4 4v14H5zM14 3v6h5M9 12h6m-6 4h6"),
    topic(
      "publishing",
      "Publishing plan",
      "M3 5h18v16H3zM3 10h18M8 2v5m8-5v5M8 14h3m2 0h3",
      "Plan of a magazine",
    ),
    topic("writing", "Write an article", "M4 20h4L20 8l-4-4L4 16zM13 7l4 4", "Article in work"),
    topic(
      "moderation",
      "Comments to check",
      "M3 4h18v13H10l-5 4v-4H3zM8 10.5l3 3 5-6",
      "Comments that wait for an answer",
    ),
    topic(
      "account",
      "Your account",
      "M12 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8M4 21v-2q0-5 5-5h6q5 0 5 5v2",
      "Account of a person",
    ),
  ]),
  group(
    "Detail examples",
    Object.values(profiles).map(({ slug, name, lesson }) =>
      topic(
        slug,
        name,
        "M7 21 9 9h6l2 12M4 21h16M8 9V5l4-3 4 3v4M2 5h3m14 0h3",
        `${lesson ? "Video" : "Chart"} · ${name}`,
      ),
    ),
    "topic-detail-pages",
  ),
];

export const catalogue = [...reference, ...examples];
export const topics = catalogue.flatMap(({ entries }) => entries);
function titles(groups) {
  return Object.fromEntries(
    groups.flatMap(({ entries }) => entries.map(({ id, title }) => [id, title])),
  );
}
export const pages = titles(reference);
export const compositions = titles(examples);

const variants = [
  ["choices", "searchable-selection", "segmented", "chips"],
  ["figures", "images"],
  ["video", "playlist"],
  ["single-choice", "multiple-choice", "answer-cards"],
  ["site", "journal", "member"],
  ["article", "technical", "essay"],
  ["panel", "rounds", "desk"],
  ["detail-pages", ...Object.keys(profiles)],
];

function icon(path) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg>`;
}

export function navigation(current) {
  const links = catalogue.map(({ name, anchor, entries }) => {
    const active = entries.some(({ id }) => id === current);
    return `<details data-section="${anchor}"${active ? " open" : ""}>
      <summary>${name}${icon("m6 9 6 6 6-6")}</summary>
      ${entries.map(({ id, label, icon: path }) => `<a href="./${id}.html"${id === current ? ' aria-current="page"' : ""}>${icon(path)}${label}</a>`).join("\n      ")}
    </details>`;
  });
  return `<aside class="sidebar" id="guide-navigation" aria-label="Guide catalogue">
    <a class="guide-all" href="./index.html#catalogue">${icon("M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z")}All pages</a>
    <nav aria-label="CSS documentation">${links.join("\n    ")}</nav>
  </aside>`;
}

export function locationBar(current) {
  const at = topics.findIndex(({ id }) => id === current);
  const item = topics[at];
  const section = catalogue.find(({ entries }) => entries.includes(item));
  const group = variants.find((ids) => ids.includes(current));
  const others = group ? topics.filter(({ id }) => group.includes(id) && id !== current) : [];
  const example = Object.hasOwn(compositions, current);
  const previous = topics[at - 1],
    next = topics[at + 1];
  function neighbour(name, entry, path) {
    if (!entry) return "";
    const label = `${name} · ${entry.label}`;
    return `<a href="./${entry.id}.html" aria-label="${label}" title="${label}">${icon(path)}</a>`;
  }
  return `<nav class="guide-location" aria-label="Guide location">
    <a href="./index.html#${section.anchor}">${section.name}</a>
    ${example ? `<h2 id="guide-topic-title" tabindex="-1">${item.label}</h2>` : ""}
    <div class="guide-steps">
      ${
        others.length
          ? `<details class="guide-variants">
        <summary>Variants ${icon("m6 9 6 6 6-6")}</summary>
        <div>${others.map(({ id, label }) => `<a href="./${id}.html">${label}</a>`).join("")}</div>
      </details>`
          : ""
      }
      ${example ? `<a class="guide-standalone" href="./example-${current}.html">${icon("M3 10V3h7M14 3h7v7M21 14v7h-7M10 21H3v-7")}Standalone</a>` : ""}
      ${neighbour("Previous", previous, "M20 12H4m7-7-7 7 7 7")}
      ${neighbour("Next", next, "M4 12h16m-7-7 7 7-7 7")}
    </div>
  </nav>`;
}
