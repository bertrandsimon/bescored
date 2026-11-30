import { getNewsCollection } from "./mongodb";
import { resolveR2ImageUrl } from "./r2";

const MONTHS_FR = [
  "Janvier",
  "Février",
  "Mars",
  "Avril",
  "Mai",
  "Juin",
  "Juillet",
  "Août",
  "Septembre",
  "Octobre",
  "Novembre",
  "Décembre",
];
const MONTHS_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function dateLabelFrom(publishedAt, lang) {
  const match = String(publishedAt || "").match(/^(\d{4})-(\d{2})/);
  if (!match) return "";
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) return "";
  const months = lang === "en" ? MONTHS_EN : MONTHS_FR;
  return `${months[monthIndex]} ${match[1]}`;
}

const NEWS_DESCRIPTION_MAX = 383;

function sanitizeLocale(locale = {}, publishedAt, lang) {
  return {
    title: String(locale.title || "").trim(),
    description: String(locale.description || "")
      .trim()
      .slice(0, NEWS_DESCRIPTION_MAX),
    dateLabel: dateLabelFrom(publishedAt, lang),
    category: String(locale.category || "").trim(),
  };
}

function sanitizeLink(value) {
  if (value == null) return null;
  const link = String(value || "").trim();
  return link || null;
}

export async function nextNewsUid(publishedAt) {
  const year = String(publishedAt || new Date().toISOString()).slice(0, 4);
  const collection = await getNewsCollection();
  const docs = await collection
    .find({ uid: { $regex: `^${year}-\\d+$` } }, { projection: { uid: 1 } })
    .toArray();
  let max = 0;
  for (const doc of docs) {
    const n = Number(String(doc.uid).split("-")[1]);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return `${year}-${max + 1}`;
}

export function sanitizeNews(payload = {}, { uid } = {}) {
  const publishedAt = String(payload.publishedAt || "").slice(0, 10);
  const localeFr = sanitizeLocale(payload.locale?.fr, publishedAt, "fr");
  const localeEn = sanitizeLocale(payload.locale?.en, publishedAt, "en");
  const nextUid = uid || payload.uid;

  if (!nextUid) {
    throw new Error("Missing news uid");
  }

  return {
    uid: nextUid,
    publishedAt,
    imageUrl: String(payload.imageUrl || "").trim(),
    link: Object.prototype.hasOwnProperty.call(payload, "link")
      ? sanitizeLink(payload.link)
      : null,
    locale: {
      fr: localeFr,
      en: localeEn,
    },
  };
}

function mapNews(doc, locale = "fr") {
  const translation = doc.locale?.[locale] || doc.locale?.fr || {};

  return {
    uid: doc.uid,
    href: doc.link || "#",
    imageUrl: resolveR2ImageUrl(doc.imageUrl),
    title: translation.title,
    description: translation.description,
    datetime: doc.publishedAt,
    date: translation.dateLabel,
    category: { title: translation.category },
  };
}

export async function getNews(locale = "fr") {
  const collection = await getNewsCollection();
  const docs = await collection.find({}).sort({ publishedAt: -1 }).toArray();
  return docs.map((doc) => mapNews(doc, locale));
}

export async function listNewsRaw() {
  const collection = await getNewsCollection();
  return collection
    .find({}, { projection: { _id: 0 } })
    .sort({ publishedAt: -1 })
    .toArray();
}

export async function getNewsItem(uid, locale = "fr") {
  const collection = await getNewsCollection();
  const doc = await collection.findOne({ uid });
  if (!doc) return null;
  return mapNews(doc, locale);
}

export async function createNews(payload) {
  const publishedAt = String(payload.publishedAt || "").slice(0, 10);
  const uid = payload.uid || (await nextNewsUid(publishedAt));
  const doc = sanitizeNews(payload, { uid });
  if (!doc.publishedAt || !doc.locale.fr.title) {
    throw new Error("Title and date are required");
  }
  const collection = await getNewsCollection();
  const existing = await collection.findOne({ uid: doc.uid });
  if (existing) {
    throw new Error("An entry with this id already exists");
  }
  await collection.insertOne(doc);
  const { _id, ...rest } = doc;
  return rest;
}

export async function updateNews(uid, payload) {
  const collection = await getNewsCollection();
  const current = await collection.findOne({ uid });
  if (!current) return null;
  const doc = sanitizeNews(
    {
      ...current,
      ...payload,
      link: Object.prototype.hasOwnProperty.call(payload, "link")
        ? payload.link
        : current.link,
      locale: payload.locale || current.locale,
    },
    { uid }
  );
  await collection.updateOne(
    { uid },
    { $set: doc, $unset: { createdAt: "", updatedAt: "" } }
  );
  return doc;
}

export async function deleteNews(uid) {
  const collection = await getNewsCollection();
  const result = await collection.deleteOne({ uid });
  return result.deletedCount > 0;
}
