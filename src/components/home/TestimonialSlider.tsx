"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { cn } from "@/lib/utils";

const TESTIMONIALS = [
  {
    quote:
      "I found a cardiologist near my office, picked an evening slot, and had the consultation confirmed before I finished my coffee. The whole flow just worked.",
    name: "Ayesha R.",
    detail: "Cardiology consultation, City Hospital",
  },
  {
    quote:
      "Booking my son's pediatric follow-up took two minutes. Having the visit summary and prescription in one place afterwards removed all the usual paperwork stress.",
    name: "Tanvir H.",
    detail: "Pediatrics follow-up visit",
  },
  {
    quote:
      "I compared consultation fees between dermatologists before choosing one, which is something I could never do over the phone with clinics.",
    name: "Sadia M.",
    detail: "Dermatology appointment",
  },
  {
    quote:
      "The specialist listings show verified credentials and hospital affiliation, so I felt confident about who I was booking before paying.",
    name: "Imran K.",
    detail: "Orthopedics consultation",
  },
];

export function TestimonialSlider() {
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const goTo = useCallback((nextIndex: number) => {
    setIndex(((nextIndex % TESTIMONIALS.length) + TESTIMONIALS.length) % TESTIMONIALS.length);
  }, []);

  useEffect(() => {
    if (isPaused) {
      return;
    }
    timerRef.current = setInterval(() => {
      setIndex((current) => (current + 1) % TESTIMONIALS.length);
    }, 6000);
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isPaused]);

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-8"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      aria-roledescription="carousel"
      aria-label="Patient feedback"
    >
      <Quote
        className="absolute top-6 right-6 size-10 text-teal-100"
        aria-hidden="true"
      />
      <div
        aria-live={isPaused ? "off" : "polite"}
        className="relative min-h-44"
      >
        {TESTIMONIALS.map((testimonial, slideIndex) => (
          <figure
            key={testimonial.name}
            aria-hidden={slideIndex !== index}
            className={cn(
              "flex flex-col gap-4 transition-opacity duration-500",
              slideIndex === index
                ? "relative opacity-100"
                : "pointer-events-none absolute inset-0 opacity-0",
            )}
          >
            <div className="flex items-center gap-1" aria-label="Rated 5 out of 5">
              {Array.from({ length: 5 }).map((_, starIndex) => (
                <Star
                  key={starIndex}
                  className="size-4 fill-amber-400 text-amber-400"
                  aria-hidden="true"
                />
              ))}
            </div>
            <blockquote className="text-sm leading-relaxed text-slate-700 sm:text-base">
              &ldquo;{testimonial.quote}&rdquo;
            </blockquote>
            <figcaption className="mt-auto">
              <p className="text-sm font-semibold text-slate-900">
                {testimonial.name}
              </p>
              <p className="text-xs text-slate-500">{testimonial.detail}</p>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
        <div className="flex items-center gap-2" role="tablist" aria-label="Choose testimonial">
          {TESTIMONIALS.map((testimonial, slideIndex) => (
            <button
              key={testimonial.name}
              type="button"
              role="tab"
              aria-selected={slideIndex === index}
              aria-label={`Show feedback ${slideIndex + 1} of ${TESTIMONIALS.length}`}
              onClick={() => goTo(slideIndex)}
              className={cn(
                "size-2.5 rounded-full transition-colors",
                slideIndex === index
                  ? "bg-teal-600"
                  : "bg-slate-200 hover:bg-teal-300",
              )}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Show previous testimonial"
            onClick={() => goTo(index - 1)}
            className="flex size-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Show next testimonial"
            onClick={() => goTo(index + 1)}
            className="flex size-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
