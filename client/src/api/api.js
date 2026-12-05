import axios from "axios";

// One axios instance for the whole app.
//
// baseURL:
//  - Development: Vite forwards /api/... to Express (5000).
//  - Production: Vercel forwards /api/... to the Render API.
//
const api = axios.create({
    baseURL: "",
    withCredentials: true,
});

// If the server is not running (or crashed), the Vite proxy answers 502/504
// with no JSON error. Turn that into a message people can understand,
// so pages can keep using error.response.data.error everywhere.
const SERVER_DOWN = "Cannot reach the BuildFlow server. Make sure it is running (cd server → npm run dev).";

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        const hasServerMessage = Boolean(error.response?.data?.error);
        if (!error.response || ([502, 503, 504].includes(status) && !hasServerMessage)) {
            error.response = { ...error.response, status: status || 0, data: { error: SERVER_DOWN } };
            error.message = SERVER_DOWN;
        }
        return Promise.reject(error);
    },
);

export default api;
