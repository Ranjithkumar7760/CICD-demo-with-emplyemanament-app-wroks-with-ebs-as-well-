import axios from 'axios';

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 10000, headers: { 'Content-Type': 'application/json' } });

api.interceptors.request.use((request) => {
	const session = JSON.parse(localStorage.getItem('peopleboard_session') || 'null');
	if (session?.token) request.headers.Authorization = `Bearer ${session.token}`;
	return request;
});
