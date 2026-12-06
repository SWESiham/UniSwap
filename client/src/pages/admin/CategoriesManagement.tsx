import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Edit3, Plus, Power, Search, Trash2, X } from "lucide-react";
import {
  createAdminCategoryApi,
  deleteAdminCategoryApi,
  getAdminCategoriesApi,
  updateAdminCategoryApi,
  type AdminCategory,
} from "../../services/admin.api";

export const CategoriesManagement = () => {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminCategory | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    let active = true;
    getAdminCategoriesApi()
      .then((data) => {
        if (!active) return;
        setCategories(data.categories);
        setError("");
      })
      .catch((err: any) => {
        if (!active) return;
        setError(
          err?.response?.data?.error ||
            err?.response?.data?.message ||
            "Failed to load categories"
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((cat) => {
      if (statusFilter === "active" && !cat.isActive) return false;
      if (statusFilter === "inactive" && cat.isActive) return false;
      if (!q) return true;
      return (
        cat.name.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q)
      );
    });
  }, [categories, search, statusFilter]);

  const openCreateModal = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setIsActive(true);
    setModalError("");
    setModalOpen(true);
  };

  const openEditModal = (cat: AdminCategory) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description);
    setIsActive(cat.isActive);
    setModalError("");
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || description.trim().length < 3) {
      setModalError("Name (min 2 chars) and description (min 3 chars) are required.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setModalError("");
      setFeedback("");
      if (editing) {
        const res = await updateAdminCategoryApi(editing._id, {
          name: name.trim(),
          description: description.trim(),
          isActive,
        });
        setCategories((prev) =>
          prev
            .map((c) => (c._id === editing._id ? res.category : c))
            .sort((a, b) => a.name.localeCompare(b.name))
        );
        setFeedback(`Updated category "${res.category.name}".`);
      } else {
        const res = await createAdminCategoryApi({
          name: name.trim(),
          description: description.trim(),
          isActive,
        });
        setCategories((prev) =>
          [...prev, res.category].sort((a, b) => a.name.localeCompare(b.name))
        );
        setFeedback(`Created category "${res.category.name}".`);
      }
      setModalOpen(false);
    } catch (err: any) {
      setModalError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to save category"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (cat: AdminCategory) => {
    try {
      setError("");
      setFeedback("");
      const res = await updateAdminCategoryApi(cat._id, { isActive: !cat.isActive });
      setCategories((prev) =>
        prev.map((c) => (c._id === cat._id ? res.category : c))
      );
      setFeedback(
        `"${cat.name}" is now ${res.category.isActive ? "active" : "inactive"}.`
      );
    } catch (err: any) {
      setError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to toggle category status"
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setSaving(true);
      setError("");
      setModalError("");
      setFeedback("");
      await deleteAdminCategoryApi(deleteTarget._id);
      setCategories((prev) => prev.filter((c) => c._id !== deleteTarget._id));
      setFeedback(`Deleted category "${deleteTarget.name}".`);
      setDeleteTarget(null);
    } catch (err: any) {
      setModalError(
        err?.response?.data?.error ||
          err?.response?.data?.message ||
          "Failed to delete category"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h2>Categories Management</h2>
          <p>Organize marketplace item categories and control public visibility.</p>
        </div>
        <button className="admin-btn admin-btn-primary" onClick={openCreateModal}>
          <Plus size={16} />
          Add Category
        </button>
      </div>

      {error && <div className="admin-alert admin-alert-error">{error}</div>}
      {feedback && <div className="admin-alert admin-alert-success">{feedback}</div>}

      <div className="admin-card">
        <div className="admin-toolbar">
          <div className="admin-search-box">
            <Search size={16} className="admin-search-icon" />
            <input
              type="text"
              className="admin-input"
              placeholder="Search categories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="admin-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter categories by status"
          >
            <option value="all">All Categories</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>

        {loading ? (
          <div className="admin-empty">
            <div className="admin-spinner" style={{ margin: "0 auto 10px" }} />
            Loading categories...
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="admin-empty">
            {categories.length === 0
              ? "No categories found. Add your first marketplace category."
              : "No categories match your search or filter."}
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Description</th>
                  <th>Listings</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCategories.map((cat) => (
                  <tr key={cat._id}>
                    <td>
                      <strong>{cat.name}</strong>
                    </td>
                    <td style={{ color: "#cbd5e1", maxWidth: "360px" }}>
                      {cat.description}
                    </td>
                    <td>{cat.listingCount}</td>
                    <td>
                      {cat.isActive ? (
                        <span className="admin-badge admin-badge-success">Active</span>
                      ) : (
                        <span className="admin-badge admin-badge-muted">Inactive</span>
                      )}
                    </td>
                    <td>
                      <div className="admin-actions-row">
                        <button
                          className="admin-btn admin-btn-sm admin-btn-secondary"
                          onClick={() => openEditModal(cat)}
                        >
                          <Edit3 size={14} />
                          Edit
                        </button>
                        <button
                          className="admin-btn admin-btn-sm admin-btn-secondary"
                          onClick={() => handleToggleActive(cat)}
                        >
                          <Power size={14} />
                          {cat.isActive ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          className="admin-btn admin-btn-sm admin-btn-danger"
                          onClick={() => {
                            setModalError("");
                            setDeleteTarget(cat);
                          }}
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="admin-modal-overlay" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>{editing ? "Edit Category" : "Create Category"}</h3>
              <button
                className="admin-icon-btn"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {modalError && <div className="admin-alert admin-alert-error">{modalError}</div>}
              <div className="admin-field">
                <label htmlFor="cat-name">Category Name *</label>
                <input
                  id="cat-name"
                  type="text"
                  className="admin-input"
                  placeholder="e.g., Engineering Calculators"
                  minLength={2}
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="admin-field">
                <label htmlFor="cat-desc">Description *</label>
                <textarea
                  id="cat-desc"
                  className="admin-textarea"
                  placeholder="Short description of items in this category..."
                  minLength={3}
                  maxLength={300}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </div>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "14px",
                  color: "#e2e8f0",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Active (visible to students when creating or browsing listings)
              </label>

              <div className="admin-modal-actions">
                <button
                  type="button"
                  className="admin-btn admin-btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-btn admin-btn-primary"
                  disabled={saving}
                >
                  {saving ? "Saving..." : editing ? "Save Changes" : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="admin-modal-overlay" role="dialog" aria-modal="true">
          <div className="admin-modal">
            <div className="admin-modal-header">
              <h3>Delete Category</h3>
              <button
                className="admin-icon-btn"
                onClick={() => setDeleteTarget(null)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ margin: "0 0 14px", color: "#cbd5e1", fontSize: "14px", lineHeight: 1.5 }}>
              Delete category <strong>{deleteTarget.name}</strong>? Categories with linked
              listings cannot be deleted and should be deactivated instead.
            </p>
            {modalError && <div className="admin-alert admin-alert-error">{modalError}</div>}
            <div className="admin-modal-actions">
              <button
                className="admin-btn admin-btn-secondary"
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                className="admin-btn admin-btn-danger"
                disabled={saving}
                onClick={handleConfirmDelete}
              >
                {saving ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
