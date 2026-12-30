import api from '../../../core/interceptor/api-interceptor';

export function getUserProfile(params) {
    return api.get('/api/getUserProfile', { params });
}

export function enrollUser(payload) {
    return api.post('/api/enrollUser', payload);
}