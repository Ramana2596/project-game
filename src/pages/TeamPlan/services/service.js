// File: src/pages/TeamPlan/services/service.js
// Purpose: API calls for Ops Business Plan

import api from "../../../core/interceptor/api-interceptor";

// Fetch Ops Plan data
export function getOpsPlanQuery(queryParams) {
  return api.get("/api/getOpsPlanQuery", { params: queryParams });
}

// Fetch Ops Plan guide data
export function getOpsPlanGuide(queryParams) {
  return api.get("/api/getOpsPlanGuide", { params: queryParams });
}

// Bulk update API call, accepts array of rows from in-memory table (TVP)
export function updateOpsPlanBulk(rows, userId) {
  return api.post("/api/updateOpsPlanBulk", {
    rows,
    userId,
  });
}

