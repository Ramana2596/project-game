// Module: Strategy Master | Purpose: API calls
import api from "../../../core/interceptor/api-interceptor";

const post = (cmdLine) => (payload) =>
  api.post("/api/updateStrategyMaster", { ...payload, cmdLine });

export const getStrategyMaster = (params) =>
  api.get("/api/getStrategyMaster", { params });
export const addStrategyMaster = post("Add_Strategy");
export const updateStrategyMaster = post("Update_Strategy");