
// services/mrService.js – API calls (SP -> API -> front-end)
// Purpose: Fetch Production and Sales information.
// API Format: GET - Plain Array

import api from '../../../core/interceptor/api-interceptor';
import { toDate } from '../utils/mrFormat';

// Production Record Information
export function getProductionInfo(queryParams, period) {
    return api.get('/api/getProductionInfo', {
        params: {
            ...queryParams,
            ...(period ? { productionMonth: toDate(period) } : {})
        }
    });
}

// Sales Record Information
export function getSalesInfo(queryParams, period) {
    return api.get('/api/getSalesInfo', {
        params: {
            ...queryParams,
            ...(period ? { productionMonth: toDate(period) } : {})
        }
    });
}
