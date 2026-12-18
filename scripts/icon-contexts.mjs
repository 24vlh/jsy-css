const backupDrive = "M19 8l-1-4H5L2 14v5q0 1 1 1h6M2 14h7M6 17h1";
const backupClock = "M22 16a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0M16.5 13v3l2 1";

// New drawings live with the context that introduces them. Reuse an existing
// drawing by name in another set so it keeps the same key, geometry and paint.
export const contexts = {
  desktop: {
    title: "Desktop",
    include:
      "Pin,Arrow up,Arrow down,Drag handle,Zoom in,Zoom out,Contrast,Reset,Reorder,Folder upload,Terminal,Disk,Device,Processor,Monitor,Laptop,Server,Keyboard,Remote desktop,Connection,Launcher,Add application,Maintenance,Folder,File,Archive,Key,Lock,Shield,Power,Activity,Inspect,Information,Help,Add,Edit,Copy,Save,Delete,Close,Check,Error,Warning,Retry,Pending,Download,Upload,Adjustments,Sidebar,Arrow left,Arrow right,Chevron down,Search",
    drawings: {
      Backup: `${backupDrive}${backupClock}`,
      Restore: `${backupDrive}M15 10l-4 4 4 4M11 14h6q5 0 5 6v1`,
      Clone: "M3 9l2-6h14l2 6v3H3zM3 9h18m-4 1.5h.2M4 15l-1 3v3h18v-3l-1-3M3 18h18m-4 1.5h.2",
      "File backup": `M9 22H4V2h10l5 5v1M13 2v6h6${backupClock}`,
      "Disk image": "M4 3h16v18H4zM16 10a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 10h.1M7 18h5m4 0h1",
      "Disk lock": "M9 5H5L2 15v5h20v-5H2M6 17.5h1M13 7h8v6h-8zM15 7V5a2 2 0 1 1 4 0v2",
      "Open folder": "M3 20V5h6l2 3h9v2M3 20l4-8h15l-4 8z",
      "New folder": "M3 19V5h7l2 3h9v3M3 19h8m7-6v8m-4-4h8",
      "Select folder": "M21 11V7H11L9 4H3v16h8m2-3 3 3 6-7",
      Eject: "M3 15 12 4l9 11H3ZM3 20h18",
      Start: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M10 8l6 4-6 4z",
      Stop: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9h6v6H9z",
      Refresh: "M3 4v6h6M3 10a9 9 0 0 1 16-4M21 20v-6h-6m6 0a9 9 0 0 1-16 4",
      Restart: "M4 3v6h6M4 9a9 9 0 1 1 0 6M12 9v6",
      "Shut down": "M4 18v2h16v-2M12 2v7M8 4a6.5 6.5 0 1 0 8 0",
      "Set default": "M12 2 3 6v12l9 4 9-4V6zM7 12l3 3 7-7",
      "Open terminal": "M12 4H3v16h18v-8M6 9l3 3-3 3m6 0h3m0-7 6-6m-5 0h5v5",
      "Run history": "M3 4v6h6M3 10a9 9 0 1 1 2 8M10 8l6 4-6 4z",
      "Drive check": "M21 11l-2-7H5L2 14v5h8M2 14h9M6 16.5h1m6 1 3 3 6-7",
      Cancel: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M6 6l12 12",
    },
  },
  website: {
    title: "Website",
    include:
      "Carousel,Zoom in,Zoom out,Menu,Sidebar,Contents,Search,Bookmark,Favourite,Share,Arrow right,Arrow left,Chevron down,Play,Pause,Audio,Image,Film,Expand,Playlist,Open,Download,Globe,Help,Close,Information,Adjustments",
    drawings: {
      Home: "M2 11 12 3l10 8M5 9v12h5v-7h4v7h5V9",
      Article: "M4 3h16v18H4zM7 7h10M7 11h4v5H7zm7 0h3m-3 4h3",
      Gallery: "M7 3h14v14H7zM3 7v14h14M7 14l5-5 4 4 2-2 3 3M17 7h.15",
      "Reading time":
        "M2 5h6l4 2 4-2h6v6M2 5v13h6l4 2V7M22 17a4 4 0 1 1-8 0 4 4 0 1 1 8 0M18 15v2l1 1",
      Captions:
        "M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2zM10 9H8a3 3 0 0 0 0 6h2m8-6h-2a3 3 0 0 0 0 6h2",
      "Full screen": "M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6",
      "Map pin": "M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 0 1 14 0M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
      Compass: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-3 6-5 2 3-6z",
      Calendar: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M7 14h1m4 0h1m4 0h.1M7 17h1",
      Link: "m10 14 4-4m-5 1-3 3a3 3 0 0 0 4 4l3-3m-2-6 3-3a3 3 0 0 1 4 4l-3 3",
      Basket: "M2 9h20l-3 11H5zM7 9l3-6m7 6-3-6M9 13v3m6-3v3",
      "Back to top": "M4 4h16M6 14l6-6 6 6m-6-6v13",
    },
  },
  saas: {
    title: "SaaS",
    include:
      "Pin,Arrow up,Arrow down,Drag handle,Reorder,Panel,Trend,Checklist,Archive,Activity,Server,Key,Lock,Shield,Inspect,Adjustments,Sidebar,Search,Add,Edit,Save,Delete,Copy,Report,Download,Upload,Check,Error,Warning,Pending,Retry,Help,Close,Refresh,Calendar",
    drawings: {
      Dashboard: "M3 3h8v10H3zM15 3h6v5h-6zM3 17h8v4H3zM15 12h6v9h-6z",
      Team: "M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20v-1a6 5 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6m1 3a5 5 0 0 1 5 5v1",
      "Add member": "M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20a7 6 0 0 1 14 0m3-13v6m-3-3h6",
      Roles: "M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20a6 6 0 0 1 9-5M17 11l5 2v3q0 4-5 6-5-2-5-6v-3z",
      Billing: "M2 5h20v14H2zM2 10h20M6 15h4",
      Invoice: "M5 2h14v20l-3.5-2-3.5 2-3.5-2L5 22zM9 7h6M9 11h6M9 15h3",
      Filter: "M3 4h18l-7 9v6l-4 2v-8z",
      Sort: "M7 3v18m-4-4 4 4 4-4M17 21V3m-4 4 4-4 4 4",
      "Audit log":
        "M3 4h14v5M3 4v16h7M6 8h7M6 12h3M22 16a5 5 0 1 1-10 0 5 5 0 1 1 10 0M17 13v3l2 1",
      Usage: "M3 3v18h18M8 17v-6M13 17V5M18 17V8",
      "API token": "M8 6l-6 6 6 6M16 6l6 6-6 6M14 4l-4 16",
      Integration: "M8 2v6m8-6v6M5 8h14v3a7 7 0 0 1-14 0zM12 18v4",
    },
  },
  social: {
    title: "Social",
    include:
      "Share,Bookmark,Favourite,Copy,Open,Link,Image,Film,Play,Team,Add member,Globe,Search,Close,Check",
    drawings: {
      Message: "M3 4h18v13H9l-6 4zM7 9h10m-10 4h6",
      Reply: "M10 4 2 11l8 7v-5c6 0 9 2 12 7-1-9-5-12-12-12z",
      Forward: "m14 4 8 7-8 7v-5c-6 0-9 2-12 7 1-9 5-12 12-12z",
      Send: "M2 10 22 2l-8 20-3-9zM11 13 22 2",
      Like: "M12 21 4 13C-3 5 7 0 12 7c5-7 15-2 8 6z",
      Follow: "M13 11a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 22a7 5 0 0 1 14 0m3-20v6m-3-3h6",
      Notifications: "M4 17h16l-2-3V9a6 6 0 1 0-12 0v5zM10 20q2 3 4 0",
      Mention: "M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0v2a3 3 0 0 0 6 0v-2a10 10 0 1 0-4 8",
      Mail: "M2 5h20v14H2zM2 6l10 8L22 6",
      Profile:
        "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0M6 18a7 7 0 0 1 12 0",
      "Live stream":
        "M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M8 7a6.5 6.5 0 0 0 0 10M16 7a6.5 6.5 0 0 1 0 10M5 4a10 10 0 0 0 0 16M19 4a10 10 0 0 1 0 16",
      Conversation: "M2 3h15v11H8l-5 4v-4H2zM20 8h2v11h-2v3l-4-3h-6v-2",
    },
  },
};
