/**
 * JSON specifications for the waiting-room screen.
 *
 * Same grammar as the doctor screen, different shape: this display is read at
 * a distance, so it is one enormous token plus a short "up next" list.
 */

import { formatTime, statusModifier } from "../../shared/formatters.js";

/** The hero panel: the appointment currently being called. */
const currentCallSpec = (current) => {
  if (!current) {
    return {
      tagName: "div",
      classList: "hero hero--idle",
      children: [
        { tagName: "p", classList: "hero__eyebrow", textContent: "Waiting room" },
        { tagName: "p", classList: "hero__idle", textContent: "No appointment is being called right now" },
        { tagName: "p", classList: "hero__note", textContent: "Please wait for your number to appear" }
      ]
    };
  }

  return {
    tagName: "div",
    classList: "hero",
    children: [
      { tagName: "p", classList: "hero__eyebrow", textContent: "Now serving" },
      { tagName: "p", classList: "hero__token", textContent: current.appointmentCode },
      { tagName: "p", classList: "hero__name", textContent: current.patientName },
      {
        tagName: "p",
        classList: "hero__meta",
        children: [
          { tagName: "span", classList: ["hero__pill", statusModifier(current.status)], textContent: current.status },
          { tagName: "span", textContent: ` called at ${formatTime(current.calledAt)}` }
        ]
      }
    ]
  };
};

/** The next few waiting patients, so people can judge how long they have. */
const upNextSpec = (appointments = []) => {
  const waiting = appointments
    .filter((item) => item.status === "Waiting")
    .sort((a, b) => a.appointmentNumber - b.appointmentNumber)
    .slice(0, 5);

  return {
    tagName: "div",
    classList: "upnext",
    children: [
      { tagName: "h2", classList: "upnext__title", textContent: "Up next" },
      waiting.length
        ? {
            tagName: "ol",
            classList: "upnext__list",
            children: waiting.map((item) => ({
              tagName: "li",
              classList: "upnext__item",
              children: [
                { tagName: "span", classList: "upnext__token", textContent: item.appointmentCode },
                { tagName: "span", classList: "upnext__name", textContent: item.patientName }
              ]
            }))
          }
        : { tagName: "p", classList: "upnext__empty", textContent: "Nobody is waiting." }
    ]
  };
};

/** Small counters along the bottom of the screen. */
const summarySpec = (counts = {}) => ({
  tagName: "div",
  classList: "summary",
  children: [
    { tagName: "span", children: [
      { tagName: "strong", textContent: String(counts.waiting ?? 0) },
      { tagName: "span", textContent: " waiting" }
    ] },
    { tagName: "span", children: [
      { tagName: "strong", textContent: String(counts.completed ?? 0) },
      { tagName: "span", textContent: " completed" }
    ] },
    { tagName: "span", children: [
      { tagName: "strong", textContent: String(counts.total ?? 0) },
      { tagName: "span", textContent: " registered today" }
    ] }
  ]
});

export { currentCallSpec, upNextSpec, summarySpec };
