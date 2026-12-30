import api from "../../../core/interceptor/api-interceptor";

export function getStrategyMaster(queryParams) {
  return api.get("/api/getStrategyMaster", {
    params: { ...queryParams },
  });
}

export function addStrategyMaster(strategyMasterPayload) {
  return api.post("/api/updateStrategyMaster", {
    ...strategyMasterPayload,
    cmdLine: "Add_Strategy",
  });
}

export function updateStrategyMaster(strategyMasterPayload) {
  return api.post("/api/updateStrategyMaster", {
    ...strategyMasterPayload,
    cmdLine: "Update_Strategy",
  });
}

export function deleteStrategyMaster(strategyMasterPayload) {
  return api.post("/api/updateStrategyMaster", {
    ...strategyMasterPayload,
    cmdLine: "Delete_Strategy",
  });
}