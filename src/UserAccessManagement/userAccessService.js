import axios from "axios";
import { BASE_URL } from "../config/baseURL";

const authConfig = () => ({
  headers: {
    Authorization: `Bearer ${sessionStorage.getItem("token") || ""}`,
  },
});

/** Uses the existing admin user-list endpoint. No new API or permission field is introduced. */
export async function fetchAllUsers() {
  const firstResponse = await axios.get(`${BASE_URL}/auth/admin/get-users?page=1&pageSize=100`, authConfig());
  const firstPage = firstResponse.data || {};
  const users = [...(firstPage.users || [])];
  const totalPages = firstPage.totalPages || 1;

  for (let page = 2; page <= totalPages; page += 1) {
    const response = await axios.get(`${BASE_URL}/auth/admin/get-users?page=${page}&pageSize=100`, authConfig());
    users.push(...(response.data?.users || []));
  }

  return users;
}

/** Uses the existing admin edit endpoint and the application's existing field names. */
export async function updateUserAccess(userId, accessChanges) {
  const response = await axios.put(`${BASE_URL}/auth/admin/edit/${userId}`, accessChanges, authConfig());
  return response.data;
}

