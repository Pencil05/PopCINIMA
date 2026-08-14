"use client";

import { useEffect, useState } from "react";
import {
  catalogEntityTypes,
  type CatalogEntityType,
} from "@/lib/catalog/validation";

type RecordRow = {
  id: string;
  slug: string;
  name?: string;
  canonicalTitle?: string;
  description?: string;
  shortDescription?: string;
  state?: string;
  visibility?: string;
};

export function CatalogManager() {
  const [entity, setEntity] = useState<CatalogEntityType>("movies");
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [editing, setEditing] = useState<RecordRow | null>(null);
  const [status, setStatus] = useState("Loading catalog…");
  async function load(target = entity) {
    setStatus("Loading catalog…");
    const response = await fetch(`/api/admin/catalog?entity=${target}`);
    const data = (await response.json()) as {
      error?: string;
      records: RecordRow[];
    };
    if (!response.ok) {
      setStatus(data.error ?? "Unable to load catalog");
      return;
    }
    setRecords(data.records);
    setStatus(`${data.records.length} records`);
  }
  useEffect(() => {
    const timer = window.setTimeout(() => void load(entity), 0);
    return () => window.clearTimeout(timer);
    // The selected entity is the request boundary for this catalog view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entity]);
  async function submit(form: FormData) {
    const id = String(form.get("id") ?? "");
    const body = {
      slug: form.get("slug"),
      name: form.get("name"),
      title: form.get("name"),
      description: form.get("description"),
      shortDescription: form.get("description"),
      synopsis: form.get("description"),
      state: form.get("state") ?? "DRAFT",
      visibility: form.get("visibility") ?? "PRIVATE",
      rightsOwner: form.get("rightsOwner"),
      licenseType: form.get("licenseType"),
      rightsStart: form.get("rightsStart"),
      rightsEnd: form.get("rightsEnd"),
      evidenceReference: form.get("evidenceReference"),
    };
    const response = await fetch(
      `/api/admin/catalog?entity=${entity}${id ? `&id=${encodeURIComponent(id)}` : ""}`,
      {
        method: id ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    const data = (await response.json()) as {
      message?: string;
      error?: string;
    };
    setStatus(
      response.ok
        ? `${id ? "Updated" : "Created"} ${body.name}`
        : (data.message ?? data.error ?? "Catalog operation failed"),
    );
    if (response.ok) {
      setEditing(null);
      await load();
    }
  }
  async function remove(row: RecordRow) {
    if (
      !window.confirm(
        `Delete ${row.name ?? row.canonicalTitle}? This cannot be undone.`,
      )
    )
      return;
    const response = await fetch(
      `/api/admin/catalog?entity=${entity}&id=${encodeURIComponent(row.id)}`,
      { method: "DELETE", headers: { "x-confirm-catalog-delete": row.id } },
    );
    setStatus(response.ok ? "Record deleted" : "Delete failed");
    if (response.ok) await load();
  }
  return (
    <div className="catalog-manager">
      <div className="cms-tabs" role="tablist" aria-label="Catalog entities">
        {catalogEntityTypes.map((item) => (
          <button
            type="button"
            role="tab"
            aria-selected={entity === item}
            key={item}
            onClick={() => {
              setEntity(item);
              setEditing(null);
            }}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="cms-workspace">
        <form action={(form) => void submit(form)} className="cms-form">
          <p className="card-kicker">
            {editing ? "Edit record" : "Create record"}
          </p>
          <input type="hidden" name="id" value={editing?.id ?? ""} />
          <label>
            Name
            <input
              name="name"
              required
              maxLength={200}
              defaultValue={editing?.name ?? editing?.canonicalTitle ?? ""}
              key={`name-${editing?.id}`}
            />
          </label>
          <label>
            Slug
            <input
              name="slug"
              required
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              defaultValue={editing?.slug ?? ""}
              key={`slug-${editing?.id}`}
            />
          </label>
          <label>
            Description
            <textarea
              name="description"
              maxLength={5000}
              defaultValue={
                editing?.description ?? editing?.shortDescription ?? ""
              }
              key={`desc-${editing?.id}`}
            />
          </label>
          {entity === "movies" ? (
            <>
              <label>
                Lifecycle state
                <select name="state" defaultValue={editing?.state ?? "DRAFT"}>
                  <option>DRAFT</option>
                  <option>PENDING_REVIEW</option>
                  <option>APPROVED</option>
                  <option>SCHEDULED</option>
                  <option>PUBLISHED</option>
                  <option>BLOCKED</option>
                  <option>ARCHIVED</option>
                </select>
              </label>
              <label>
                Rights owner
                <input name="rightsOwner" maxLength={200} />
              </label>
              <label>
                License type
                <input name="licenseType" maxLength={100} />
              </label>
              <label>
                Rights start
                <input name="rightsStart" type="datetime-local" />
              </label>
              <label>
                Rights end
                <input name="rightsEnd" type="datetime-local" />
              </label>
              <label>
                Evidence reference
                <input name="evidenceReference" maxLength={500} />
              </label>
            </>
          ) : null}
          {entity === "movies" ||
          entity === "categories" ||
          entity === "collections" ? (
            <label>
              Visibility
              <select
                name="visibility"
                defaultValue={editing?.visibility ?? "PRIVATE"}
              >
                <option>PRIVATE</option>
                <option>PUBLIC</option>
                {entity === "movies" ? <option>UNLISTED</option> : null}
              </select>
            </label>
          ) : null}
          <div className="cms-actions">
            <button className="button button-primary" type="submit">
              {editing ? "Save changes" : "Create"}
            </button>
            {editing ? (
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setEditing(null)}
              >
                Cancel
              </button>
            ) : null}
          </div>
        </form>
        <div className="cms-table-wrap">
          <div className="cms-table-heading">
            <strong>{entity}</strong>
            <span role="status">{status}</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Slug</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {records.map((row) => (
                <tr key={row.id}>
                  <td>{row.name ?? row.canonicalTitle}</td>
                  <td>
                    <code>{row.slug}</code>
                  </td>
                  <td>
                    <button type="button" onClick={() => setEditing(row)}>
                      Edit
                    </button>
                    <button type="button" onClick={() => void remove(row)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {records.length === 0 ? (
            <p className="cms-empty">
              No records yet. Create the first one without changing source code.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
