import axios from "axios";

// One axios instance for the whole app.
//
// baseURL:
//  - Development: "" -> requests go to /api/... on the Vite server (5180),
//    and the Vite proxy forwards them to Express (5000). See vite.config.js.
//  - Production: set VITE_BASE_URL to the deployed server URL
//    (e.g. https://buildflow-api.onrender.com) in the frontend host.
//
// withCredentials: send the httpOnly login cookie with every request.
const api = axios.create({
    baseURL: import.meta.env.VITE_BASE_URL || "",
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
