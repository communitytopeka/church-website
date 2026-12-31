// Church facts used across every page. Change a fact here once and rebuild.
export const site = {
  name: "Community Church",
  url: "https://communitytopeka.com/",
  // Set to "communitytopeka.com" on launch day (writes the CNAME file).
  customDomain: "",
  version: "20261231k",
  description:
    "Community Church is a church in Topeka, Kansas, across from Washburn University. Sundays at 10 AM. Find your people, find your purpose.",
  serviceTime: "10 AM",
  address: "1819 SW 21st St",
  cityStateZip: "Topeka, KS 66604",
  mapsUrl: "https://maps.google.com/?q=1819+SW+21st+St,+Topeka,+KS+66604",
  churchCenter: "https://topeka.churchcenter.com",
  forms: {
    planVisit: "https://topeka.churchcenter.com/people/forms/482270",
    prayer: "https://topeka.churchcenter.com/people/forms/197821",
    contact: "https://topeka.churchcenter.com/people/forms/432651",
    nextStep: "https://topeka.churchcenter.com/people/forms/952236",
    joinTeam: "https://topeka.churchcenter.com/people/forms/383462",
    gaveLife: "https://topeka.churchcenter.com/people/forms/206673",
    baptism: "https://topeka.churchcenter.com/registrations/events/3827035",
  },
  giving: "https://topeka.churchcenter.com/giving",
  groups: "https://topeka.churchcenter.com/groups",
  social: {
    instagram: "https://www.instagram.com/communitytopeka/",
    facebook: "https://www.facebook.com/communitytopeka",
    youtube: "https://www.youtube.com/@communitytopeka",
  },
};

export const nav = [
  { key: "visit", label: "Plan a Visit", href: "/visit/" },
  { key: "kids", label: "Kids", href: "/kids/" },
  { key: "about", label: "About", href: "/about/" },
  { key: "watch", label: "Watch", href: "/watch/" },
  { key: "events", label: "Events", href: "/events/" },
  { key: "give", label: "Give", href: "/give/" },
];

export const footerHelp = [
  { label: "Anxiety", href: "/help/anxiety/" },
  { label: "Depression", href: "/help/depression/" },
  { label: "Grief", href: "/help/grief/" },
  { label: "Addiction", href: "/help/addiction/" },
  { label: "Loneliness", href: "/help/loneliness/" },
  { label: "Marriage", href: "/help/marriage/" },
];
