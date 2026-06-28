import axios from "axios";
const api = axios.create({ baseURL: "https://data-migrating-tool.onrender.com/api" });
export default api;