// lib/scholarships.ts

export type Scholarship = {
  active: boolean;
  slug: string;
  title: string;
  description: string;
  award: string;

  educationPath: string;
  schoolType: string;
  communityService: string;
  gpaRequirement: string;

  providerName: string;
  providerWebsite: string;
  applicationUrl: string;
  applicationType: "internal" | "external";
};

export const normalizeSlug = (value: unknown): string =>
  String(value ?? "").trim().toLowerCase();

const SHEET_URL =
  "https://opensheet.elk.sh/19TS0og78hGhHj9t2uPC_ShYT3GL90Gw1wpXExQoiZE8/Scholarships";

const normalizeScholarship = (row: Record<string, unknown>): Scholarship => {
  const active = String(row.active ?? "TRUE").trim().toUpperCase() === "TRUE";
  const title = String(row.title ?? "").trim();
  const slug = normalizeSlug(row.slug);

  return {
    active,
    slug,
    title,
    description: String(row.description ?? "").trim(),
    award: String(row.award ?? "Varies").trim(),
    educationPath: String(row.educationPath ?? "All").trim(),
    schoolType: String(row.schoolType ?? "All").trim(),
    communityService: String(row.communityService ?? "All").trim(),
    gpaRequirement: String(row.gpaRequirement ?? "All").trim(),
    providerName: String(row.providerName ?? "").trim(),
    providerWebsite: String(row.providerWebsite ?? "").trim(),
    applicationUrl: String(row.applicationUrl ?? "").trim(),
    applicationType: row.applicationType === "internal" ? "internal" : "external",
  };
};

type ScholarshipFetchOptions = { signal?: AbortSignal; fresh?: boolean };

const fetchRawScholarships = async (
  options: ScholarshipFetchOptions = {}
): Promise<Record<string, unknown>[]> => {
  const res = await fetch(SHEET_URL, {
    signal: options.signal,
    ...(options.fresh ? { cache: "no-store" as const } : { next: { revalidate: 60 } }),
  });

  if (!res.ok) {
    throw new Error("Failed to fetch scholarships");
  }

  const data = await res.json();
  if (!Array.isArray(data) || data.some((row) => !row || typeof row !== "object" || Array.isArray(row))) {
    throw new Error("Invalid scholarship data");
  }
  return data as Record<string, unknown>[];
};

export const SCHOOL_SPECIFIC_SLUGS = [
  "darby-school-specific",
  "hamilton-school-specific",
  "corvallis-school-specific",
  "victor-school-specific",
  "stevensville-school-specific",
  "florence-carlton-school-specific",
  "lolo-school-specific",
] as const;

export async function getScholarships(options: ScholarshipFetchOptions = {}): Promise<Scholarship[]> {
  const raw = await fetchRawScholarships(options);

  return raw
    .map(normalizeScholarship)
    .filter((scholarship) => scholarship.slug && scholarship.title && scholarship.active);
}

export async function getSchoolSpecificScholarships(): Promise<Scholarship[]> {
  const raw = await fetchRawScholarships();

  const mapped = raw
    .map(normalizeScholarship)
    .filter((scholarship) => scholarship.slug && scholarship.title);

  const lookup = new Map(
    mapped
      .map((scholarship) => {
        const key = normalizeSlug(scholarship.slug);
        return key ? [key, scholarship] : null;
      })
      .filter((entry): entry is [string, Scholarship] => Boolean(entry))
  );

  return SCHOOL_SPECIFIC_SLUGS.map((slug) => lookup.get(normalizeSlug(slug))).filter(
    (value): value is Scholarship => Boolean(value)
  );
}

export async function getSchoolSpecificScholarship(
  slug: string
): Promise<Scholarship | null> {
  const schools = await getSchoolSpecificScholarships();
  const normalized = normalizeSlug(slug);
  if (!normalized) {
    return null;
  }
  return (
    schools.find((school) => normalizeSlug(school.slug) === normalized) ?? null
  );
}

