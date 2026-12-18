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
      Clone: "M5 3h14l2 4v3H3V7zM3 7h18M5 14h14l2 4v3H3v-3zM3 18h18",
      "File backup": `M9 22H4V2h10l5 5v1M13 2v6h6${backupClock}`,
      "Disk image": "M4 3h16v18H4zM16 10a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 10h.1M7 18h5m4 0h1",
      "Disk lock": "M9 5H5L2 15v5h20v-4M2 15h7M6 17.5h1M13 7h9v6h-9zM15 7V5a2.5 2.5 0 0 1 5 0v2",
      "Open folder": "M3 20V4h7l3 3h7v1M3 20l4-9h15l-4 9z",
      "New folder": "M3 20V4h7l3 3h8v3M3 20h7M18 13v9m-4.5-4.5h9",
      "Select folder": "M3 20V4h7l3 3h8v3M3 20h7M13 17l3 3 6-7",
      Eject: "M3 15 12 4l9 11H3ZM3 20h18",
      Start: "M5 4Q5 2 7 3L21 11Q22.5 12 21 13L7 21Q5 22 5 20Z",
      Stop: "M6 4H18Q20 4 20 6V18Q20 20 18 20H6Q4 20 4 18V6Q4 4 6 4Z",
      Refresh: "M21 4v6h-6M21 10a9.25 9.25 0 0 0-16-4M3 20v-6h6M3 14a9.25 9.25 0 0 0 16 4",
      Restart: "M21 3v6h-6M21 9a9.25 9.25 0 1 0 0 6M12 7v5",
      "Shut down": "M12 2v7M7 4.5a7 7 0 1 0 10 0M4 21h16",
      "Set default": "M4 22V4Q8 1 13 3T21 3V16Q17 18 13 16T4 16M9 9l2.5 2.5L16 7",
      "Open terminal": "M11 4H2v16h20v-8M6 9l3 3-3 3m6 0h3m0-7 6-6m-5 0h5v5",
      "Run history": "M3 5h17M3 11h6M3 17h4M22 15a6 6 0 1 1-12 0 6 6 0 1 1 12 0M16 12v3l2 1",
      "Drive check": "M21 10l-2-6H5L2 14v6h8M2 14h8M6 17h1M13 17l3 3 6-7",
      Cancel: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M5 5l14 14",
    },
  },
  website: {
    title: "Website",
    include:
      "Carousel,Zoom in,Zoom out,Menu,Sidebar,Contents,Search,Bookmark,Favourite,Share,Arrow right,Arrow left,Chevron down,Play,Pause,Audio,Image,Film,Expand,Playlist,Open,Download,Globe,Help,Close,Information,Adjustments",
    drawings: {
      Home: "M2 11 12 3l10 8M5 9v12h5v-7h4v7h5V9",
      Article: "M4 2h16v20H4zM8 7h8M8 11h3v6H8zM15 12h1m-1 4h1",
      Gallery: "M7 3h14v14H7zM3 7v14h14M7 14l5-5 4 4 2-2 3 3M17 7h.15",
      "Reading time":
        "M12 7 8 5H2v13h6l2 1m2-12 4-2h6v4M12 7v3M22 16.5a5 5 0 1 1-10 0 5 5 0 1 1 10 0M17 14v2.5l2 1",
      Captions:
        "M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2zM10 9H8a3 3 0 0 0 0 6h2m8-6h-2a3 3 0 0 0 0 6h2",
      "Full screen": "M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6",
      "Map pin":
        "M19 9c0 6-7 13-7 13S5 15 5 9a7 7 0 0 1 14 0M14.5 9a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
      Compass: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M17 7l-3 7-7 3 3-7Z",
      Calendar: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M7 14h1m4 0h1m4 0h.1M7 17h1",
      Link: "M9 14l6-6M7 10l-3 3a5 5 0 0 0 7 7l3-3m3-3 3-3a5 5 0 0 0-7-7l-3 3",
      Basket: "M2 9h20l-3 11H5zM7 9l3-6m7 6-3-6M9 13v3m6-3v3",
      "Back to top": "M4 3h16M5 14l7-7 7 7M12 8v13",
    },
  },
  saas: {
    title: "SaaS",
    include:
      "Pin,Arrow up,Arrow down,Drag handle,Reorder,Panel,Trend,Checklist,Archive,Activity,Server,Key,Lock,Shield,Inspect,Adjustments,Sidebar,Search,Add,Edit,Save,Delete,Copy,Report,Download,Upload,Check,Error,Warning,Pending,Retry,Help,Close,Refresh,Calendar",
    drawings: {
      Dashboard: "M3 3h8v10H3zM15 3h6v5h-6zM3 17h8v4H3zM15 12h6v9h-6z",
      Team: "M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-1a6 5 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6m1 4q5 0 5 6",
      "Add member": "M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-1a6 5 0 0 1 12 0v1M18 7v8m-4-4h8",
      Roles:
        "M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-1a6 5 0 0 1 7-5M17 10l5 2v3q0 4-5 7-5-3-5-7v-3z",
      Billing: "M2 5h20v14H2zM2 10h20M6 15h4",
      Invoice: "M5 2h14v20l-3.5-2-3.5 2-3.5-2L5 22zM9 7h6M9 11h6M9 15h3",
      Filter: "M3 4h18l-7 9v6l-4 2v-8z",
      Sort: "M7 3v18m-4-4 4 4 4-4M17 21V3m-4 4 4-4 4 4",
      "Audit log":
        "M3 4h14v5M3 4v16h7M6 8h7M6 12h3M22 16a5 5 0 1 1-10 0 5 5 0 1 1 10 0M17 13v3l2 1",
      Usage: "M3 3v18h18M8 17v-6M13 17V5M18 17V8",
      "API token": "M12 2l9 5v10l-9 5-9-5V7zM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M12 13v3",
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
      Follow:
        "M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-1a6 5 0 0 1 12 0v1M16 7q4 5 0 10M19 4q6 8 0 16",
      Notifications: "M4 17h16l-2-3V9a6 6 0 1 0-12 0v5zM10 20q2 3 4 0",
      Mention: "M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0v2a3 3 0 0 0 6 0v-2a10 10 0 1 0-4 8",
      Mail: "M2 5h20v14H2zM2 6l10 8L22 6",
      Profile:
        "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0M6 18a7 7 0 0 1 12 0",
      "Live stream":
        "M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M8 7a6.5 6.5 0 0 0 0 10M16 7a6.5 6.5 0 0 1 0 10M5 4a10.5 10.5 0 0 0 0 16M19 4a10.5 10.5 0 0 1 0 16",
      Conversation: "M2 3h15v11H8l-5 4v-4H2zM20 8h2v11h-2v3l-4-3h-6v-2",
    },
  },
};
