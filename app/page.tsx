"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  addProject,
  deleteProject,
  fetchProjects,
  Project,
  ProjectPayload,
  ProjectStatus,
  updateProject,
} from "../services/api";

type Feedback = {
  type: "success" | "error";
  message: string;
} | null;

type FormState = {
  name: string;
  description: string;
  assigned_members: string;
  start_date: string;
  end_date: string;
  status: ProjectStatus;
};

const initialFormState: FormState = {
  name: "",
  description: "",
  assigned_members: "",
  start_date: "",
  end_date: "",
  status: "Not started",
};

function normalizeStatus(status: unknown): ProjectStatus {
  return status === "In progress" || status === "Completed"
    ? status
    : "Not started";
}

function getStatusClassName(status: unknown) {
  return normalizeStatus(status).toLowerCase().replace(/\s+/g, "-");
}

function toPayload(form: FormState): ProjectPayload {
  return {
    name: form.name.trim(),
    description: form.description.trim(),
    assigned_members: form.assigned_members.trim(),
    start_date: form.start_date || null,
    end_date: form.end_date || null,
    status: form.status,
  };
}

function toFormState(project: Project): FormState {
  return {
    name: project.name,
    description: project.description ?? "",
    assigned_members: project.assigned_members ?? "",
    start_date: project.start_date ?? "",
    end_date: project.end_date ?? "",
    status: normalizeStatus(project.status),
  };
}

function formatDate(date: string | null) {
  if (!date) return "No date";
  const [year, month, day] = date.split("-");
  if (!year || !month || !day) return date;
  return new Date(Number(year), Number(month) - 1, Number(day)).toLocaleDateString();
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [form, setForm] = useState<FormState>(initialFormState);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);

  const loadProjects = async (showInitialLoader = false) => {
    if (showInitialLoader) {
      setLoading(true);
    }

    try {
      const projectList = await fetchProjects();
      setProjects(
        projectList.map((project) => ({
          ...project,
          status: normalizeStatus(project.status),
        }))
      );
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error ? error.message : "Unable to load projects.",
      });
    } finally {
      if (showInitialLoader) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    void loadProjects(true);
  }, []);

  const handleChange = (
    field: keyof FormState,
    value: FormState[keyof FormState]
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const resetForm = () => {
    setForm(initialFormState);
    setEditingId(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const payload = toPayload(form);

      if (editingId === null) {
        await addProject(payload);
        await loadProjects();
        setFeedback({
          type: "success",
          message: "Project created successfully.",
        });
      } else {
        await updateProject(editingId, payload);
        await loadProjects();
        setFeedback({
          type: "success",
          message: "Project updated successfully.",
        });
      }

      resetForm();
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error ? error.message : "Unable to save project.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (project: Project) => {
    setEditingId(project.id);
    setForm(toFormState(project));
    setFeedback({
      type: "success",
      message: `Editing "${project.name}". Update the form and save your changes.`,
    });
  };

  const exportProjectsAsCSV = () => {
    if (projects.length === 0) return;

    const headers = [
      "ID",
      "Name",
      "Description",
      "Assigned Members",
      "Status",
      "Start Date",
      "End Date",
    ];

    const rows = projects.map((project) => [
      project.id,
      project.name,
      project.description || "",
      project.assigned_members || "",
      project.status,
      project.start_date || "",
      project.end_date || "",
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row
          .map((value) =>
            /[",\n]/.test(String(value))
              ? `"${String(value).replace(/"/g, '""')}"`
              : String(value)
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "projects-export.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDelete = async (project: Project) => {
    const confirmed = confirm(
      `Delete "${project.name}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(project.id);
    setFeedback(null);

    try {
      await deleteProject(project.id);
      await loadProjects();

      if (editingId === project.id) {
        resetForm();
      }
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error ? error.message : "Unable to delete project.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="container">
      <section className="card hero-card">
        <div className="section-heading">
        </div>

        {feedback ? (
          <div className={`feedback ${feedback.type}`}>{feedback.message}</div>
        ) : null}

        <form className="project-form" onSubmit={handleSubmit}>
          <label>
            Project name
            <input
              placeholder="write your project name here"
              value={form.name}
              onChange={(e) => handleChange("name", e.target.value)}
              required
            />
          </label>

          <label>
            Description
            <textarea
              placeholder="What is this project about?"
              value={form.description}
              onChange={(e) => handleChange("description", e.target.value)}
              rows={4}
            />
          </label>

          <label>
            Assigned members
            <input
              placeholder="members names"
              value={form.assigned_members}
              onChange={(e) => handleChange("assigned_members", e.target.value)}
            />
          </label>

          <div className="form-grid">
            <label>
              Start date
              <input
                type="date"
                value={form.start_date}
                onChange={(e) => handleChange("start_date", e.target.value)}
              />
            </label>

            <label>
              End date
              <input
                type="date"
                value={form.end_date}
                onChange={(e) => handleChange("end_date", e.target.value)}
              />
            </label>

            <label>
              Status
              <select
                value={form.status}
                onChange={(e) =>
                  handleChange("status", e.target.value as ProjectStatus)
                }
              >
                <option value="Not started">Not started</option>
                <option value="In progress">In progress</option>
                <option value="Completed">Completed</option>
              </select>
            </label>
          </div>

          <div className="form-actions">
            <button type="submit" disabled={submitting}>
              {submitting
                ? editingId === null
                  ? "Saving..."
                  : "Updating..."
                : editingId === null
                  ? "Add Project"
                  : "Save Changes"}
            </button>
            {editingId !== null ? (
              <button
                type="button"
                className="secondary-button"
                onClick={resetForm}
              >
                Cancel Edit
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <section className="card">
        <div className="section-heading compact">
          <div>
            <p className="eyebrow">Projects</p>
            <h2>Current database records</h2>
          </div>
          <div className="export-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={exportProjectsAsCSV}
              disabled={projects.length === 0}
            >
              Export CSV
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={handlePrint}
              disabled={projects.length === 0}
            >
              Print / Save PDF
            </button>
            <p className="count-pill">{projects.length} total</p>
          </div>
        </div>

        {loading ? <p className="empty-state">Loading projects...</p> : null}

        {!loading && projects.length === 0 ? (
          <p className="empty-state">
            No projects saved yet. Add your first project above.
          </p>
        ) : null}

        {!loading && projects.length > 0 ? (
          <div className="project-list">
            {projects.map((project) => (
              <article key={project.id} className="project-item">
                <div className="project-copy">
                  <div className="project-topline">
                    <h3>{project.name}</h3>
                    <span
                      className={`status status-${getStatusClassName(project.status)}`}
                    >
                      {normalizeStatus(project.status)}
                    </span>
                  </div>
                  <p>{project.description || "No description provided."}</p>
                  <div className="project-meta">
                    <span>Team: {project.assigned_members || "Unassigned"}</span>
                    <span>Start: {formatDate(project.start_date)}</span>
                    <span>End: {formatDate(project.end_date)}</span>
                  </div>
                </div>

                <div className="actions">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => handleEdit(project)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="danger-button"
                    onClick={() => handleDelete(project)}
                    disabled={deletingId === project.id}
                  >
                    {deletingId === project.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </section>
    </main>
  );
}
