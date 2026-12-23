"use client";

import { useState, useEffect } from "react";
import type { Scholarship } from "@/lib/scholarships";
import { getScholarships } from "@/lib/scholarships";
import Link from "next/link";
import MoneyRain from "@/components/MoneyRain";
import { MONEY_RAIN_TRIGGER_KEY } from "@/lib/moneyRain";

export default function BrowseScholarships() {
  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [showMoneyRain, setShowMoneyRain] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      try {
        const latest = await getScholarships();
        if (!cancelled) {
          setScholarships(latest);
          setLoadError(false);
        }
      } catch {
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const hasTrigger = window.sessionStorage.getItem(
      MONEY_RAIN_TRIGGER_KEY
    );

    if (!hasTrigger) {
      return;
    }

    window.sessionStorage.removeItem(MONEY_RAIN_TRIGGER_KEY);
    setShowMoneyRain(true);

    const cleanup = window.setTimeout(() => setShowMoneyRain(false), 2200);
    return () => window.clearTimeout(cleanup);
  }, []);

  // -----------------------------
  // Filter state (SAFE DEFAULTS)
  // -----------------------------
  const [educationPath, setEducationPath] = useState("All");
  const [schoolType, setSchoolType] = useState("All");
  const [communityService, setCommunityService] = useState("All");
  const [gpaRequirement, setGpaRequirement] = useState("All");

  // -----------------------------
  // Filtering logic (CORRECT)
  // -----------------------------
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredScholarships = scholarships.filter((s) => {
    if (normalizedQuery && !s.title.toLowerCase().includes(normalizedQuery)) {
      return false;
    }
    if (educationPath !== "All" && s.educationPath !== educationPath) {
      return false;
    }

    if (schoolType !== "All" && s.schoolType !== schoolType) {
      return false;
    }

    if (
      communityService !== "All" &&
      s.communityService !== communityService
    ) {
      return false;
    }

    if (gpaRequirement !== "All") {
      const sheetGpa = (s.gpaRequirement || "").trim();
      if (sheetGpa && sheetGpa !== gpaRequirement) {
        return false;
      }
    }

    return true;
  });

  // -----------------------------
  // JSX
  // -----------------------------
  return (
    <>
      {showMoneyRain && <MoneyRain />}
      <main className="min-h-screen bg-zinc-950 text-white px-6 py-16">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-4">
            <h1 className="text-3xl font-bold">Browse Local Scholarships</h1>

            <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
              <div className="flex min-w-0 flex-1 items-center gap-2 sm:w-72">
                <label htmlFor="scholarship-search" className="sr-only">Search scholarships by name</label>
                <input id="scholarship-search" type="search" value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search scholarship names…" aria-controls="scholarship-results"
                  className="w-full min-w-0 bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-white" />
                {searchQuery && (
                  <button type="button" onClick={() => setSearchQuery("")}
                    className="text-sm underline" aria-label="Clear scholarship search">Clear</button>
                )}
              </div>
            <Link
              href="/"
              className="bg-zinc-800 hover:bg-zinc-700 text-white px-4 py-2 rounded-lg text-sm"
            >
              ← Back
            </Link>
            </div>
          </div>
          <p className="text-zinc-400 mb-12">
            Explore scholarship opportunities available to students and residents
            of Ravalli County. To apply, click the scholarship links and complete
            applications on the organization’s website to ensure the most
            accurate information.
          </p>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-12">
            <select
              value={educationPath}
              onChange={(e) => setEducationPath(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3"
            >
              <option value="All">Education Path (All)</option>
              <option value="High School">High School</option>
              <option value="College">College</option>
              <option value="Trade School">Trade School</option>
              <option value="Graduate School">Graduate School</option>
              <option value="Other">Other</option>
            </select>

            <div className="flex flex-col gap-3">
              <select
                value={schoolType}
                onChange={(e) => setSchoolType(e.target.value)}
                className="bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3"
              >
                <option value="All">School Type (All)</option>
                <option value="Public">Public</option>
                <option value="Private">Private</option>
                <option value="Other">Other</option>
              </select>

              <Link
                href="/browse/schools"
                className="bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-sm font-semibold text-left text-white transition hover:border-zinc-700 hover:bg-zinc-900"
              >
                Browse School-Specific Scholarships
              </Link>
            </div>

            <select
              value={communityService}
              onChange={(e) => setCommunityService(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3"
            >
              <option value="All">Community Involvement (All)</option>
              <option value="Required">Required</option>
              <option value="Preferred">Preferred</option>
            </select>

            <select
              value={gpaRequirement}
              onChange={(e) => setGpaRequirement(e.target.value)}
              className="bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3"
            >
              <option value="All">GPA Requirement (All)</option>
              <option value="2.5+">2.5+</option>
              <option value="3.0+">3.0+</option>
              <option value="3.5+">3.5+</option>
              <option value="4.0">4.0</option>
            </select>
          </div>

          <p role="status" className="text-sm text-zinc-400 mb-4">
            {loading ? "Loading scholarships…" :
              `${filteredScholarships.length} scholarship${filteredScholarships.length === 1 ? "" : "s"} found`}
          </p>
          {loadError && (
            <p role="alert" className="text-sm text-amber-300 mb-4">
              Unable to refresh scholarships. Any previously loaded listings remain below.
              Please try again shortly.
            </p>
          )}
          {/* Scholarship cards */}
          <div id="scholarship-results" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {!loading && !loadError && filteredScholarships.length === 0 && (
              <p className="text-zinc-400">
                No scholarships match your search and filters. Try another name or adjust your filters.
              </p>
            )}

            {filteredScholarships.map((scholarship) => (
              <div
                key={scholarship.slug}
                className="border border-zinc-800 rounded-lg p-6 bg-zinc-900"
              >
                <h3 className="text-lg font-semibold mb-2">
                  {scholarship.title}
                </h3>

                {scholarship.description && (
                  <p className="text-sm text-zinc-400 mb-2">
                    {scholarship.description}
                  </p>
                )}

                {scholarship.award && (
                  <div className="text-sm text-zinc-300 mb-4">
                    Award: {scholarship.award}
                  </div>
                )}

                {scholarship.applicationType === "external" ? (
                  <a
                    href={scholarship.applicationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-sm font-medium underline"
                  >
                    Apply on organization website →
                  </a>
                ) : (
                  <Link
                    href={`/scholarships/${scholarship.slug}`}
                    className="inline-block text-sm font-medium underline"
                  >
                    View details →
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}
