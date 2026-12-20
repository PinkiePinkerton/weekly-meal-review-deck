const NO_CACHE_HEADERS = {
  "Cache-Control": "no-cache, no-store, must-revalidate",
  "Pragma": "no-cache",
  "Expires": "0",
};

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      ...NO_CACHE_HEADERS,
    },
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function getWeekMeta(env, requestUrl) {
  const fallback = {
    week_label: "Week of Dec 21 - Dec 27, 2026",
    proof_label: "December 21 - December 27, 2026",
    target_monday: "2026-12-21",
  };
  try {
    const metaUrl = new URL("/week_meta.json", requestUrl);
    const res = await env.ASSETS.fetch(new Request(metaUrl));
    if (res.ok) {
      const parsed = await res.json();
      return { ...fallback, ...parsed };
    }
  } catch (err) {
    console.warn("Using fallback week_meta:", err);
  }
  return fallback;
}

function renderFridgeSheetHtml(plan, weekLabel) {
  const rowsHtml = plan
    .map((item) => {
      const day = item.day || "";
      const dayClass =
        day.includes("Saturday") || day.includes("Sunday")
          ? "weekend-row"
          : "weekday-row";
      const ingDisplay = Array.isArray(item.ingredients)
        ? item.ingredients.join(", ")
        : String(item.ingredients || "");
      const rawPrep = String(item.thaw_prep || "").trim();
      let prepHtml =
        '<div class="thaw-content"></div><div class="write-in-line"></div>';
      if (rawPrep) {
        const prepParts = rawPrep
          .split(/,\s*(?=(?:Thaw|Parboil|Check)\b)/)
          .map((p) => p.trim())
          .filter(Boolean);
        prepHtml = prepParts
          .map(
            (p) =>
              `<div class="thaw-content">${escapeHtml(p)}</div><div class="write-in-line"></div>`
          )
          .join("");
      }
      const lymricLine = item.lymric
        ? `<div class="meal-line side-line"><span class="badge" style="background:#e0f2fe;color:#0369a1;">Lymric</span> ${escapeHtml(item.lymric)}</div>`
        : "";
      return `
        <tr class="${dayClass}">
            <td class="day-cell">
                <div class="day-name">${escapeHtml(day)}</div>
                <div class="slot-badge">${escapeHtml(item.slot || "")}</div>
            </td>
            <td class="meals-cell">
                <div class="meal-line"><span class="badge badge-e">E</span> <span class="entree-text">${escapeHtml(item.entree || "")}</span></div>
                <div class="meal-line side-line"><span class="badge badge-s">Veg</span> ${escapeHtml(item.veggie || "")}</div>
                <div class="meal-line side-line"><span class="badge badge-f">Fruit</span> ${escapeHtml(item.fruit || "")}</div>
                ${lymricLine}
            </td>
            <td class="ingredients-cell">
                <div class="ingredients-content">${escapeHtml(ingDisplay)}</div>
                <div class="write-in-line"></div>
            </td>
            <td class="thaw-cell">
                ${prepHtml}
            </td>
            <td class="last-day-cell">
                <div class="write-in-line-full"></div>
                <div class="write-in-line-full"></div>
            </td>
        </tr>`;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Family Meal Plan - ${escapeHtml(weekLabel)}</title>
<style>
    @page { size: letter portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        margin: 0;
        padding: 0;
        background-color: #f8fafc;
        color: #0f172a;
    }
    .page-container {
        width: 8.5in;
        min-height: 11in;
        margin: 0 auto;
        background: #ffffff;
        padding-left: 0.25in;
        padding-right: 0.25in;
        padding-bottom: 0.15in;
        padding-top: 0.75in;
    }
    .header-bar {
        text-align: center;
        border-bottom: 2px solid #1e293b;
        padding-bottom: 4px;
        margin-bottom: 6px;
    }
    .header-title {
        font-size: 20px;
        font-weight: 800;
        letter-spacing: 0.2px;
        color: #0f172a;
        text-transform: uppercase;
    }
    table.plan-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    table.plan-table th {
        background: #1e293b;
        color: #ffffff;
        text-transform: uppercase;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.4px;
        padding: 4px 6px;
        text-align: left;
        border: 1px solid #1e293b;
    }
    table.plan-table td { border: 1px solid #cbd5e1; padding: ${plan.length > 9 ? "2px 5px" : "3px 5px"}; vertical-align: top; }
    .day-cell { width: 10%; background: #f1f5f9; text-align: center; }
    .day-name { font-size: 14px; font-weight: 800; color: #0f172a; }
    .slot-badge {
        display: inline-block;
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        background: #e2e8f0;
        color: #334155;
        padding: 1px 5px;
        border-radius: 3px;
        margin-top: 2px;
    }
    .meals-cell { width: 38%; background: #ffffff; }
    .meal-line { margin-bottom: 1.5px; line-height: 1.25; }
    .entree-text { font-weight: 800; color: #0f172a; font-size: 14px; }
    .side-line { font-size: 13px; font-weight: 500; color: #1e293b; padding-left: 2px; }
    .badge {
        display: inline-block;
        padding: 1px 5px;
        border-radius: 3px;
        font-size: 9.5px;
        font-weight: 800;
        text-transform: uppercase;
        margin-right: 4px;
    }
    .badge-e { background: #0284c7; color: #ffffff; }
    .badge-s { background: #16a34a; color: #ffffff; }
    .badge-f { background: #ea580c; color: #ffffff; }
    .thaw-cell { width: 14%; background: #fafaf9; font-size: 13px; font-weight: 500; line-height: 1.25; color: #1e293b; }
    .last-day-cell { width: 12%; background: #fffbeb; padding-top: 4px; }
    .ingredients-cell { width: 26%; background: #ffffff; font-size: 13px; font-weight: 500; color: #1e293b; line-height: 1.25; }
    .write-in-line { border-bottom: 1px dashed #cbd5e1; margin-top: 2px; min-height: 8px; }
    .write-in-line-full { border-bottom: 1px dashed #cbd5e1; margin-bottom: 5px; height: 11px; }
    .weekend-row { background: #f8fafc; }
    @media print {
        html, body { background: #ffffff; height: 100%; overflow: hidden; }
        .page-container {
            box-shadow: none;
            margin: 0;
            width: 100%;
            min-height: auto;
            padding-top: 0.75in;
            padding-bottom: 0.15in;
            page-break-inside: avoid;
            page-break-after: avoid;
        }
        table.plan-table { page-break-inside: avoid; }
        tr { page-break-inside: avoid; }
    }
</style>
</head>
<body>
<div class="page-container">
    <div class="header-bar">
        <div class="header-title">${escapeHtml(weekLabel)}</div>
    </div>
    <table class="plan-table">
        <thead>
            <tr>
                <th>Day / Slot</th>
                <th>Meals (Entr&eacute;e + Sides)</th>
                <th>Ingredients</th>
                <th>Morning Prep &amp; Thaw</th>
                <th>Last Day (Write-in)</th>
            </tr>
        </thead>
        <tbody>
            ${rowsHtml}
        </tbody>
    </table>
</div>
</body>
</html>`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const meta = await getWeekMeta(env, request.url);
    const planKey = `current_plan_${meta.target_monday}`;
    const approvedKey = `approved_items_${meta.target_monday}`;

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }

    if (request.method === "POST" && (url.pathname === "/save-plan" || url.pathname === "/approve")) {
      try {
        const data = await request.json();
        if (Array.isArray(data.plan)) {
          await env.MEAL_PLANNER_KV.put(planKey, JSON.stringify(data.plan));
        }
        if (url.pathname === "/approve") {
          const payload = {
            items: Array.isArray(data.items) ? data.items : [],
            plan: Array.isArray(data.plan) ? data.plan : [],
            timestamp: data.timestamp || new Date().toISOString(),
            target_monday: meta.target_monday,
            week_label: meta.week_label,
          };
          const serialized = JSON.stringify(payload);
          await env.MEAL_PLANNER_KV.put(approvedKey, serialized);
          await env.MEAL_PLANNER_KV.put("latest_approved", serialized);
        }
        return jsonResponse({
          status: "success",
          count: Array.isArray(data.items) ? data.items.length : 0,
        });
      } catch (err) {
        return jsonResponse({ status: "error", message: String(err) }, 400);
      }
    }

    if (request.method === "GET" && url.pathname === "/current_plan.json") {
      const saved = await env.MEAL_PLANNER_KV.get(planKey);
      if (saved) {
        return new Response(saved, {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Access-Control-Allow-Origin": "*",
            ...NO_CACHE_HEADERS,
          },
        });
      }
      return env.ASSETS.fetch(request);
    }

    if (request.method === "GET" && url.pathname === "/approved_items.json") {
      const saved =
        (await env.MEAL_PLANNER_KV.get(approvedKey)) ||
        (await env.MEAL_PLANNER_KV.get("latest_approved"));
      if (saved) {
        return new Response(saved, {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Access-Control-Allow-Origin": "*",
            ...NO_CACHE_HEADERS,
          },
        });
      }
      return jsonResponse({ items: [], plan: [], target_monday: meta.target_monday });
    }

    if (
      request.method === "GET" &&
      (url.pathname === "/weekly_meal_plan.html" || url.pathname === "/weekly_meal_plan")
    ) {
      const saved = await env.MEAL_PLANNER_KV.get(planKey);
      if (saved) {
        try {
          const plan = JSON.parse(saved);
          if (Array.isArray(plan) && plan.length > 0) {
            return new Response(renderFridgeSheetHtml(plan, meta.week_label), {
              status: 200,
              headers: {
                "Content-Type": "text/html; charset=utf-8",
                ...NO_CACHE_HEADERS,
              },
            });
          }
        } catch (err) {
          console.warn("Failed parsing KV plan, falling back to static asset:", err);
        }
      }
      return env.ASSETS.fetch(request);
    }

    return env.ASSETS.fetch(request);
  },
};
