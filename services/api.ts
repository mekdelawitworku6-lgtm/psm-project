export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export type ProjectStatus = "Not started" | "In progress" | "Completed";

export type Project = {
  id: number;
  name: string;
  description: string;
  assigned_members?: string;
  start_date: string | null;
  end_date: string | null;
  status: ProjectStatus;
  created_at?: string;
  updated_at?: string;
};

export type ProjectPayload = {
  name: string;
  description: string;
  assigned_members: string;
  start_date: string | null;
  end_date: string | null;
  status: ProjectStatus;
};

type ApiErrorPayload = {
  message?: string;
};

function getFriendlyErrorMessage(error: unknown) {
  if (error instanceof Error && error.message === "Failed to fetch") {
    return "Unable to connect to the project service right now.";
  }

  return error instanceof Error ? error.message : "Request failed.";
}

async function parseResponse<T>(response: Response): Promise<T> {
  const isJson = response.headers
    .get("content-type")
    ?.includes("application/json");
  const payload = isJson ? ((await response.json()) as T | ApiErrorPayload) : null;

  if (!response.ok) {
    const errorMessage =
      payload &&
      typeof payload === "object" &&
      payload !== null &&
      "message" in payload &&
      (payload as ApiErrorPayload).message
        ? (payload as ApiErrorPayload).message
        : "Request failed.";

    throw new Error(errorMessage);
  }

  return payload as T;
}

async function request<T>(input: RequestInfo | URL, init?: RequestInit) {
  try {
    const response = await fetch(input, init);
    return await parseResponse<T>(response);
  } catch (error) {
    throw new Error(getFriendlyErrorMessage(error));
  }
}

export async function fetchProjects() {
  return request<Project[]>(`${API_URL}/projects`, { cache: "no-store" });
}

export async function addProject(data: ProjectPayload) {
  return request<Project>(`${API_URL}/projects`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateProject(id: number, data: ProjectPayload) {
  return request<Project>(`${API_URL}/projects/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function deleteProject(id: number) {
  return request<{ message: string }>(`${API_URL}/projects/${id}`, {
    method: "DELETE",
  });
}
