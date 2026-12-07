import api from '../../../core/interceptor/api-interceptor';

// Function to fetch available users (emails) from the backend

//Purpose: Fetch the initial list of available users.
export function fetchUsers(queryParams) {
    return api.get('/api/getUserRoleQuery', {
        params: {
            ...queryParams,
            cmdLine: 'Get_User'
        }
    });
}


export function fetchRoles(queryParams) {
    return api.get('/api/getUserRoleQuery', { 
        params:
        {
            ...queryParams,
            cmdLine: 'PF_Valid_Roles'
        }
    });
};

export function fetchApprovedRoles(queryParams) {
    return api.get('/api/getUserRoleQuery', { 
        params:
        {
            ...queryParams,
            cmdLine: 'Get_Active_Roles'
        }
    });
};

export function updateUserRole(userRoleList) {
    return api.post('/api/updateUserRole', { userRoleList });
}

