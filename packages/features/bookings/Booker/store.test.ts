/**
 * @vitest-environment jsdom
 */
import { BookerLayouts } from "@calcom/prisma/zod-utils";
import { afterEach, describe, expect, it } from "vitest";
import type { GetBookingType } from "../lib/get-booking";
import { createBookerStore } from "./store";

const booking: NonNullable<GetBookingType> = {
  id: 1,
  uid: "booking-uid",
  userId: 1,
  user: null,
  eventTypeId: 1,
  eventType: null,
  description: null,
  customInputs: null,
  location: null,
  smsReminderNumber: null,
  attendees: [],
  responses: { email: "attendee@example.com" },
  status: "ACCEPTED",
  startTime: new Date("2027-03-01T11:00:00Z"),
  endTime: new Date("2027-03-01T12:00:00Z"),
};

function selectedDuration(
  durationConfig: number[] | null,
  bookingData: NonNullable<GetBookingType> = booking
): number | null {
  const store = createBookerStore();
  store.getState().initialize({
    username: "pro",
    eventSlug: "multiple-duration",
    eventId: 1,
    layout: BookerLayouts.MONTH_VIEW,
    rescheduleUid: bookingData.uid,
    bookingData,
    durationConfig,
  });
  return store.getState().selectedDuration;
}

describe("Booker duration when rescheduling", () => {
  afterEach(() => {
    window.history.replaceState({}, "", "/");
  });

  it("preselects the booked duration if still offered", () => {
    expect(selectedDuration([30, 60])).toBe(60);
  });

  it("ignores a booked duration removed from the event", () => {
    expect(selectedDuration([30, 45])).toBeNull();
  });

  it("leaves single-duration events alone", () => {
    expect(selectedDuration(null)).toBeNull();
  });

  it("does not round a longer booking down to an offered duration", () => {
    expect(selectedDuration([30, 60], { ...booking, endTime: new Date("2027-03-01T12:00:30Z") })).toBeNull();
  });

  it("prefers a valid duration from the URL", () => {
    window.history.replaceState({}, "", "/?duration=30");
    expect(selectedDuration([30, 60])).toBe(30);
  });

  it("falls back to the booked duration for an unavailable URL duration", () => {
    window.history.replaceState({}, "", "/?duration=45");
    expect(selectedDuration([30, 60])).toBe(60);
    expect(window.location.search).toBe("");
  });
});
