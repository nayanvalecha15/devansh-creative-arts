const $ = (id) => document.getElementById(id);

// Every request goes to the Google Apps Script as plain text, which needs no CORS preflight.
async function api(path, body, method) {
  const res = await fetch(API_URL, {
    method: "POST",
    body: JSON.stringify({
      path, body, method: method || (body === undefined ? "GET" : "POST"),
      token: localStorage.getItem("token") || undefined,
    }),
  });
  const { status, data } = await res.json().catch(() => ({ status: 500, data: {} }));
  if (status >= 400) {
    const error = new Error(data.message || "Something went wrong. Please try again.");
    error.status = status;
    throw error;
  }
  if (path === "admin/login") localStorage.setItem("token", data.token);
  if (path === "admin/logout") localStorage.removeItem("token");
  return data;
}

const brand = () => document.body.classList.add("bc");

function showEvent(e) {
  document.title = e.name;
  for (const k of ["name", "starts", "venue", "description", "organiser"]) $(k).textContent = e[k] || "";
}
