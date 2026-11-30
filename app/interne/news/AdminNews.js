"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

const NEWS_TEXT_MAX = 383;

const emptyForm = {
  publishedAt: "",
  imageUrl: "",
  locale: {
    fr: { title: "", description: "", category: "" },
    en: { title: "", description: "", category: "" },
  },
};

export default function AdminNews() {
  const [checking, setChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [posts, setPosts] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingUid, setEditingUid] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const isEditing = Boolean(editingUid);

  async function loadPosts() {
    const res = await fetch("/api/news?raw=1");
    const data = await res.json();
    if (data.ok) setPosts(data.posts || []);
  }

  useEffect(() => {
    fetch("/api/chroniques/session")
      .then((res) => res.json())
      .then(async (data) => {
        setAuthenticated(Boolean(data.authenticated));
        if (data.authenticated) await loadPosts();
      })
      .finally(() => setChecking(false));
  }, []);

  async function login(event) {
    event.preventDefault();
    setMessage("");
    const res = await fetch("/api/chroniques/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = await res.json();
    if (!data.ok) {
      setMessage("Mot de passe incorrect.");
      return;
    }
    setAuthenticated(true);
    setPassword("");
    await loadPosts();
  }

  async function logout() {
    await fetch("/api/chroniques/login", { method: "DELETE" });
    setAuthenticated(false);
    setPosts([]);
    setForm(emptyForm);
    setEditingUid("");
  }

  function updateLocale(lang, field, value) {
    const next =
      field === "description" ? String(value || "").slice(0, NEWS_TEXT_MAX) : value;
    setForm((current) => ({
      ...current,
      locale: {
        ...current.locale,
        [lang]: { ...current.locale[lang], [field]: next },
      },
    }));
  }

  function startCreate() {
    setEditingUid("");
    setForm(emptyForm);
    setMessage("");
  }

  function startEdit(post) {
    setEditingUid(post.uid);
    setForm({
      publishedAt: post.publishedAt || "",
      imageUrl: post.imageUrl || "",
      locale: {
        fr: {
          title: post.locale?.fr?.title || "",
          description: (post.locale?.fr?.description || "").slice(
            0,
            NEWS_TEXT_MAX
          ),
          category: post.locale?.fr?.category || "",
        },
        en: {
          title: post.locale?.en?.title || "",
          description: (post.locale?.en?.description || "").slice(
            0,
            NEWS_TEXT_MAX
          ),
          category: post.locale?.en?.category || "",
        },
      },
    });
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function uploadImage(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    setMessage("");
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/news/upload", {
        method: "POST",
        body,
      });
      const data = await res.json();
      if (!data.ok) {
        setMessage(data.error || "Upload impossible.");
        return;
      }
      setForm((current) => ({ ...current, imageUrl: data.url }));
    } finally {
      setUploading(false);
    }
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      const payload = {
        publishedAt: form.publishedAt,
        imageUrl: form.imageUrl,
        locale: form.locale,
      };
      const res = await fetch(
        isEditing ? `/api/news/${encodeURIComponent(editingUid)}` : "/api/news",
        {
          method: isEditing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!data.ok) {
        setMessage(data.error || "Enregistrement impossible.");
        return;
      }
      setMessage(isEditing ? "News mise à jour." : "News créée.");
      setEditingUid("");
      setForm(emptyForm);
      await loadPosts();
    } finally {
      setSaving(false);
    }
  }

  async function remove(uid) {
    if (!window.confirm("Supprimer cette news ?")) return;
    const res = await fetch(`/api/news/${encodeURIComponent(uid)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!data.ok) {
      setMessage(data.error || "Suppression impossible.");
      return;
    }
    if (editingUid === uid) startCreate();
    setMessage("News supprimée.");
    await loadPosts();
  }

  const sortedPosts = useMemo(
    () =>
      [...posts].sort((a, b) =>
        String(b.publishedAt).localeCompare(String(a.publishedAt))
      ),
    [posts]
  );

  if (checking) {
    return <p className="pt-40 text-center font-light">Chargement…</p>;
  }

  if (!authenticated) {
    return (
      <div className="max-w-md mx-auto pt-40 px-6 pb-24">
        <p className="oswald uppercase text-3xl text-center">
          <span className="font-semibold">News</span>{" "}
          <span className="font-light">interne</span>
        </p>
        <form onSubmit={login} className="mt-10 flex flex-col gap-4">
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Mot de passe"
            className="rounded-md border border-gray-300 px-3 py-2"
            required
          />
          <button type="submit" className="btn btn-blue">
            Entrer
          </button>
          {message && <p className="text-sm text-red-600">{message}</p>}
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto pt-36 px-6 pb-24">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <p className="oswald uppercase text-3xl">
          <span className="font-semibold">News</span>{" "}
          <span className="font-light">interne</span>
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/interne/chroniques"
            className="oswald uppercase text-sm px-4 py-2 border border-gray-300 rounded"
          >
            Chroniques
          </Link>
          <button type="button" className="btn btn-blue" onClick={startCreate}>
            Nouvelle news
          </button>
          <button
            type="button"
            className="oswald uppercase text-sm px-4 py-2 border border-gray-300 rounded"
            onClick={logout}
          >
            Déconnexion
          </button>
        </div>
      </div>

      {message && <p className="mt-4 text-sm text-[#178090]">{message}</p>}

      <form
        onSubmit={save}
        className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-6 rounded-xl border-2 border-[#4DB4C4] p-6 bg-white"
      >
        <div className="flex flex-col gap-3">
          <label className="text-sm font-semibold">Date</label>
          <input
            type="date"
            value={form.publishedAt}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                publishedAt: event.target.value,
              }))
            }
            className="rounded-md border border-gray-300 px-3 py-2"
            required
          />
        </div>

        <div className="flex flex-col gap-3">
          <label className="text-sm font-semibold">Image</label>
          <input
            type="file"
            accept="image/*"
            onChange={uploadImage}
            disabled={uploading}
          />
          {uploading && <p className="text-sm text-gray-500">Upload…</p>}
          {form.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={form.imageUrl}
              alt=""
              className="max-h-32 w-auto rounded-md object-contain"
            />
          )}
        </div>

        {["fr", "en"].map((lang) => (
          <div key={lang} className="flex flex-col gap-3">
            <p className="oswald uppercase blue">
              {lang === "fr" ? "Français" : "English"}
            </p>
            <input
              type="text"
              value={form.locale[lang].category}
              onChange={(event) =>
                updateLocale(lang, "category", event.target.value)
              }
              placeholder="Tag"
              className="rounded-md border border-gray-300 px-3 py-2"
            />
            <input
              type="text"
              value={form.locale[lang].title}
              onChange={(event) =>
                updateLocale(lang, "title", event.target.value)
              }
              placeholder="Titre"
              className="rounded-md border border-gray-300 px-3 py-2"
              required={lang === "fr"}
            />
            <textarea
              value={form.locale[lang].description}
              onChange={(event) =>
                updateLocale(lang, "description", event.target.value)
              }
              maxLength={NEWS_TEXT_MAX}
              placeholder="Texte"
              className="rounded-md border border-gray-300 px-3 py-2 min-h-[160px]"
            />
            <p className="text-xs text-gray-500 text-right">
              {form.locale[lang].description.length}/{NEWS_TEXT_MAX}
            </p>
          </div>
        ))}

        <div className="lg:col-span-2 flex gap-3">
          <button type="submit" className="btn btn-blue" disabled={saving}>
            {isEditing ? "Mettre à jour" : "Créer"}
          </button>
          {isEditing && (
            <button
              type="button"
              className="oswald uppercase text-sm px-4 py-2 border border-gray-300 rounded"
              onClick={startCreate}
            >
              Annuler
            </button>
          )}
        </div>
      </form>

      <div className="mt-12 flex flex-col gap-4">
        {sortedPosts.map((post) => (
          <div
            key={post.uid}
            className="rounded-xl border border-gray-200 p-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4"
          >
            <div className="flex gap-4">
              {post.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={post.imageUrl}
                  alt=""
                  className="h-16 w-24 object-cover rounded-md shrink-0"
                />
              )}
              <div>
                <p className="text-xs text-gray-500">
                  {post.publishedAt} · {post.locale?.fr?.category}
                </p>
                <p className="mt-1 font-semibold">
                  {post.locale?.fr?.title || post.uid}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn btn-blue text-sm"
                onClick={() => startEdit(post)}
              >
                Modifier
              </button>
              <button
                type="button"
                className="oswald uppercase text-sm px-3 py-2 border border-red-300 text-red-700 rounded"
                onClick={() => remove(post.uid)}
              >
                Supprimer
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
