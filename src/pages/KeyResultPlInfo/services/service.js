import api from '../../../core/interceptor/api-interceptor';

export function getKeyResultPlInfo(queryParams) {
    return api.get('/api/getKeyResultPlInfo',
        {
            params: { ...queryParams }
        });
}