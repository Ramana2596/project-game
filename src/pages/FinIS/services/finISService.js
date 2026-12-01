// Component Name : finISService
// Module         : FinIS (Income Statement)
// Purpose        : Standardized API calls for Income Statement module

import api from "../../../core/interceptor/api-interceptor";

// Get Income Statement information
export function getIncomeStatementInfo(queryParams) {
    return api.get("/api/getIncomeStatementInfo", {
        params: { ...queryParams },
    });
}

export default { getIncomeStatementInfo };