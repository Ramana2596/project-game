import api from '../../../core/interceptor/api-interceptor';

export function getStrategyBenefit(queryParams) {
    return api.get('/api/getStrategyBenefit',
        {
            params: { ...queryParams }
        });
}