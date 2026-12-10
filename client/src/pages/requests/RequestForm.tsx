import { useContext, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthContext } from "../../context/AuthContext";
import { getCategories } from "../../services/categories.api";
import {
  createRequest,
  getRequestById,
  updateRequest,
} from "../../services/requests.api";
import { extractApiError } from "../../utils";
import "./requests-shared.css";

export default function RequestForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { user, loading: authLoading } = useContext(AuthContext);
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();

  const [categories, setCategories] = useState<Array<{ _id: string; name: string }>>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [budget, setBudget] = useState("");
  const [faculty, setFaculty] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login", { replace: true });
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    getCategories()
      .then((data) => {
        if (Array.isArray(data)) setCategories(data);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!isEdit || !id) return;
    getRequestById(id)
      .then((request) => {
        setTitle(request.title);
        setDescription(request.description);
        setCategory(
          typeof request.category === "object"
            ? request.category._id
            : request.category,
        );
        setBudget(request.budget != null ? String(request.budget) : "");
        setFaculty(request.faculty || "");
      })
      .catch((err) => {
        setError(
          extractApiError(err, t("dev4.loadRequestError"), i18n.language as "en" | "ar"),
        );
      });
  }, [id, isEdit, t, i18n.language]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        category,
        ...(budget !== "" ? { budget: Number(budget) } : {}),
        ...(faculty.trim() ? { faculty: faculty.trim() } : {}),
      };

      if (isEdit && id) {
        await updateRequest(id, payload);
        navigate(`/requests/${id}`);
        return;
      }

      const result = await createRequest(payload);
      setToast(t("dev4.requestLiveToast"));
      setTimeout(() => {
        navigate(`/requests/${result.request._id}`);
      }, 600);
    } catch (err) {
      setError(
        extractApiError(err, t("dev4.saveRequestError"), i18n.language as "en" | "ar"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return <div className="dev4-page dev4-loading">{t("dev4.loading")}</div>;
  }

  return (
    <div className="dev4-page">
      <div className="dev4-header">
        <div>
          <h1>{isEdit ? t("dev4.editRequestTitle") : t("dev4.createRequestTitle")}</h1>
          <p>{t("dev4.createRequestSubtitle")}</p>
        </div>
      </div>

      {toast && <div className="dev4-toast">{toast}</div>}
      {error && <div className="dev4-error">{error}</div>}

      <form className="dev4-form dev4-card" onSubmit={handleSubmit}>
        <label>
          {t("dev4.fieldTitle")}
          <input value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} maxLength={120} />
        </label>
        <label>
          {t("dev4.fieldDescription")}
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} required rows={6} minLength={10} maxLength={2000} />
        </label>
        <label>
          {t("dev4.fieldCategory")}
          <select value={category} onChange={(e) => setCategory(e.target.value)} required>
            <option value="">{t("dev4.selectCategory")}</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("dev4.fieldBudget")}
          <input
            type="number"
            min={0}
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder={t("dev4.fieldBudgetOptional")}
          />
        </label>
        <label>
          {t("dev4.fieldFaculty")}
          <input value={faculty} onChange={(e) => setFaculty(e.target.value)} maxLength={100} />
        </label>
        <div className="dev4-form-actions">
          <button type="submit" className="dev4-btn dev4-btn-primary" disabled={submitting}>
            {submitting ? t("dev4.saving") : isEdit ? t("dev4.saveChanges") : t("dev4.publishRequest")}
          </button>
          <button type="button" className="dev4-btn dev4-btn-secondary" onClick={() => navigate(-1)}>
            {t("dev4.cancel")}
          </button>
        </div>
      </form>
    </div>
  );
}