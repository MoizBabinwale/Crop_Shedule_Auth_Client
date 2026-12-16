import axios from "axios";

import { BASE_URL } from "../config/baseURL.js";

export const getCropData = async ({ page = 1, pageSize = 25, search = "" } = {}) => {
  try {
    const response = await axios.get(`${BASE_URL}/crop`, { params: { page, pageSize, search } });
    if (response) {
      return response;
    }
  } catch (error) {
    console.error("Error fetching users:", error);
    return [];
  }
};

const farmerRequest = (method, path = "", data, params) => {
  const token = sessionStorage.getItem("token");
  return axios({
    method,
    url: `${BASE_URL}/farmers${path}`,
    data,
    params,
    headers: { Authorization: `Bearer ${token}` },
  });
};

export const getFarmers = async ({ page = 1, pageSize = 25, search = "" } = {}) =>
  (await farmerRequest("get", "", undefined, { page, pageSize, search })).data;
export const getFarmerOptions = async () => (await farmerRequest("get", "/quotation-options")).data;
export const addFarmer = async (data) => (await farmerRequest("post", "", data)).data;
export const updateFarmer = async (id, data) => (await farmerRequest("put", `/${id}`, data)).data;
export const deleteFarmer = async (id) => (await farmerRequest("delete", `/${id}`)).data;

const relationRequest = (method, path = "", data) => {
  const token = sessionStorage.getItem("token");
  return axios({ method, url: `${BASE_URL}/relations${path}`, data, headers: { Authorization: `Bearer ${token}` } });
};
export const getRelations = async () => (await relationRequest("get")).data;
export const addRelation = async (name) => (await relationRequest("post", "", { name })).data;
export const deleteRelation = async (id) => (await relationRequest("delete", `/${id}`)).data;

// Function to get crop by ID
export const getCropById = async (cropId) => {
  try {
    const res = await axios.get(`${BASE_URL}/crop/${cropId}`);
    return res.data;
  } catch (err) {
    console.error("Error fetching crop by ID:", err);
    throw err;
  }
};

export const submitData = async (cropId, schedule) => {
  try {
    const token = sessionStorage.getItem("token");
    const user = JSON.parse(sessionStorage.getItem("user"));
    const res = await axios.post(
      `${BASE_URL}/schedule/create/${cropId}`,
      {
        ...schedule,
        userId: user._id,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    return res.data;
  } catch (error) {
    console.error("Error creating schedule:", error);
    throw error;
  }
};

export const editCropData = async (editCropId, newCrop) => {
  try {
    const token = sessionStorage.getItem("token");
    const res = await axios.put(`${BASE_URL}/crop/${editCropId}`, newCrop, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return res.data;
  } catch (error) {
    console.error("Error fetching users:", error);
    return [];
  }
};
export const addCropData = async (data) => {
  try {
    const token = sessionStorage.getItem("token");
    const user = JSON.parse(sessionStorage.getItem("user"));

    const res = await axios.post(
      `${BASE_URL}/crop/add`,
      {
        ...data,
        userId: user?._id, // ✅ send userId
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    return res.data;
  } catch (error) {
    console.error("Error adding crop:", error);
    throw error;
  }
};

export const deleteCropById = async (id) => {
  try {
    const token = sessionStorage.getItem("token");
    const res = await axios.delete(`${BASE_URL}/crop/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return res.data;
  } catch (error) {
    console.error("Error fetching users:", error);
    return [];
  }
};

export const getProductList = async () => {
  const res = await axios.get(`${BASE_URL}/products`);
  if (res) {
    return res.data;
  }
};

export const addProduct = async (data) => {
  const res = await axios.post(`${BASE_URL}/products`, data);
  return res.data;
};

export const updateProductById = async (id, data) => {
  const res = await axios.put(`${BASE_URL}/products/${id}`, data);
  return res.data;
};

export const deleteProductById = async (id) => {
  const res = await axios.delete(`${BASE_URL}/products/${id}`);
  return res.data;
};

export const getSchedulesByCropId = async (cropId) => {
  try {
    const token = sessionStorage.getItem("token");
    const res = await axios.get(`${BASE_URL}/schedule/get/${cropId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (res) {
      return res.data;
    }
    return res;
  } catch (error) {
    console.error("Error ", error);
    return error;
  }
};

// QUOTATION APIS
export const createQuotation = async (quotationData) => {
  try {
    const token = sessionStorage.getItem("token");
    const response = await axios.post(
      `${BASE_URL}/quotations`,

      quotationData,

      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    return response.data;
  } catch (error) {
    console.error("Error creating quotation:", error);
    throw new Error(error.response?.data?.message || error.response?.data?.error || "Failed to create quotation.");
  }
};

export const getAllQuotations = async ({ page = 1, pageSize = 50, search = "" } = {}) => {
  try {
    const token = sessionStorage.getItem("token"); // ✅ moved here

    if (!token) {
      throw new Error("No auth token found");
    }

    const res = await axios.get(`${BASE_URL}/quotations/all`, {
      params: { page, pageSize, search },
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return res.data;
  } catch (error) {
    console.error("Error fetching quotations:", error);
    throw error;
  }
};

export const getQuotationCalendarFeed = async (month, year) => {
  try {
    const token = sessionStorage.getItem("token"); // ✅ moved here

    if (!token) {
      throw new Error("No auth token found");
    }
  const res = await axios.get(
    `${BASE_URL}/quotations/calendar?month=${month}&year=${year}`,
    {
      headers: {
       Authorization: `Bearer ${token}`,
      },
    }
  );

  return res.data.quotations;
  }
   catch (error) {
    console.error("Error creating quotation:", error);
    throw new Error(error.response?.data?.error || "Failed to create quotation.");
  }
};

export const getQuotationReminders = async () => {
  try {
    const token = sessionStorage.getItem("token");

    if (!token) {
      throw new Error("No auth token found");
    }

    const res = await axios.get(`${BASE_URL}/quotation/reminders`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return res.data;
  } catch (error) {
    console.error("Error fetching quotation reminders:", error);
    throw new Error(error.response?.data?.error || error.response?.data?.message || "Failed to load quotation reminders.");
  }
};

export const getQuotationById = async (id) => {
  try {
      const token = sessionStorage.getItem("token"); // ✅ moved here

    if (!token) {
      throw new Error("No auth token found");
    }

    const res = await axios.get(`${BASE_URL}/quotations/${id}`,{
      headers: {
       Authorization: `Bearer ${token}`,
      },
    });
    return res.data;
  } catch (error) {
    console.error("Error creating quotation:", error);
    throw new Error(error.response?.data?.error || "Failed to create quotation.");
  }
};

export const updateQuotation = async (id, data) => {
  const token = sessionStorage.getItem("token"); // ✅ moved here

  if (!token) {
    throw new Error("No auth token found");
  }

  const res = await axios.put(`${BASE_URL}/quotations/${id}`, data, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  return res.data;
};

export const updateQuotationActiveState = async (id, isActive) => {
  const token = sessionStorage.getItem("token");

  if (!token) {
    throw new Error("No auth token found");
  }

  const res = await axios.put(
    `${BASE_URL}/quotations/${id}/active`,
    { isActive },
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    },
  );

  return res.data;
};

export const deleteQuotation = async (id) => {
  const token = sessionStorage.getItem("token");

  const res = await fetch(`${BASE_URL}/quotations/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) throw new Error("Failed to delete quotation");
  return res.json();
};

export const getScheduleBillByScheduleId = async (scheduleId) => {
  try {
    const token = sessionStorage.getItem("token");
    const res = await axios.get(`${BASE_URL}/schedulebill/${scheduleId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return res.data;
  } catch (error) {
    if (error.response && error.response.status === 404) return null;
    console.error("Error fetching schedule bill:", error);
    throw error;
  }
};

export const createScheduleBill = async (payload) => {
  try {
    const token = sessionStorage.getItem("token");
    const res = await axios.post(`${BASE_URL}/schedulebill`, payload, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return res;
  } catch (error) {
    console.error("Error creating schedule bill:", error);
    throw error;
  }
};
export const createQuotationBill = async (quotationId, totalAcres) => {
  try {
    // Step 1: Fetch Quotation (you might already have it in frontend, or fetch if needed)
    const quotationBillRes = await axios.post(`${BASE_URL}/quotationbills/${quotationId}/${totalAcres}`);
    return quotationBillRes.data;
  } catch (error) {
    console.error("Error generating quotation bill:", error);
    throw error;
  }
};

export const getQuotationBillById = async (billId) => {
  try {
    const res = await axios.get(`${BASE_URL}/quotationbills/${billId}`);
    return res.data;
  } catch (error) {
    console.error("Error getting bill:", error);
    throw error;
  }
};

export const createProformaInvoice = async (invoiceData) => {
  const token = sessionStorage.getItem("token");
  if (!token) throw new Error("No auth token found");

  const res = await axios.post(`${BASE_URL}/proforma-invoices`, invoiceData, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data.invoice;
};

export const getFarmerQuotations = async (farmerId) => {
  const token = sessionStorage.getItem("token");
  const res = await axios.get(`${BASE_URL}/proforma-invoices/farmer/${farmerId}/quotations`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data.quotations;
};

export const createCombinedProformaInvoice = async (invoiceData) => {
  const token = sessionStorage.getItem("token");
  if (!token) throw new Error("No auth token found");
  const res = await axios.post(`${BASE_URL}/proforma-invoices/combined`, invoiceData, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data.invoice;
};

export const getProformaInvoiceById = async (invoiceId) => {
  const token = sessionStorage.getItem("token");
  if (!token) throw new Error("No auth token found");

  const res = await axios.get(`${BASE_URL}/proforma-invoices/${invoiceId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data.invoice;
};

export const getCombinedProformaInvoices = async ({ page = 1, pageSize = 25, search = "" } = {}) => {
  const token = sessionStorage.getItem("token");
  if (!token) throw new Error("No auth token found");
  const res = await axios.get(`${BASE_URL}/proforma-invoices/combined/list`, {
    params: { page, pageSize, search },
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

export const deleteProformaInvoice = async (invoiceId) => {
  const token = sessionStorage.getItem("token");
  if (!token) throw new Error("No auth token found");
  const res = await axios.delete(`${BASE_URL}/proforma-invoices/${invoiceId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};
export const getScheduleById = async (scheduleId) => {
  try {
    const token = sessionStorage.getItem("token");
    const res = await axios.get(`${BASE_URL}/schedule/${scheduleId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return res.data;
  } catch (error) {
    console.error("Error getting schedule:", error);
    throw error;
  }
};

// Fetch all instructions
export const getInstructions = async () => {
  const res = await axios.get(`${BASE_URL}/instructions`);
  return res.data;
};

// Add a new instruction
export const addInstruction = async (text) => {
  const res = await axios.post(`${BASE_URL}/instructions`, { text });
  return res.data;
};
export const editInstruction = async (id, text) => {
  const res = await axios.post(`${BASE_URL}/instructions/${id}`, { text });
  return res.data;
};
export const deleteInstruction = async (id) => {
  const res = await axios.post(`${BASE_URL}/instructions/delinstruction/${id}`);
  return res.data;
};

export const copyCrop = async (cropId, data) => {
  const token = sessionStorage.getItem("token");

  const res = await axios.post(`${BASE_URL}/schedule/copyCrop/${cropId}`, data, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return res.data;
};

export const getUserQuotations = async ({ page = 1, pageSize = 50 } = {}) => {
  const token = sessionStorage.getItem("token");
  const res = await axios.get(`${BASE_URL}/quotations/by-user`, {
    params: { page, pageSize },
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

// ✅ Update user profile API
export const updateUserProfile = async (userId, data) => {
  try {
    const token = sessionStorage.getItem("token");

    const res = await axios.put(`${BASE_URL}/auth/admin/edit/${userId}`, data, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    return res.data;
  } catch (error) {
    console.error("Error updating profile:", error);
    throw error;
  }
};

export const submitContactMessage = async (data) => {
  const token = sessionStorage.getItem("token");

  const res = await axios.post(`${BASE_URL}/notifications/contact`, data, {
    headers: { Authorization: `Bearer ${token}` },
  });

  return res.data;
};

// Get all notifications
export const getNotifications = async () => {
  try {
    const token = sessionStorage.getItem("token");
    if (token) {
      const res = await axios.get(BASE_URL + "/notifications", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return res.data;
    }
  } catch (error) {
    console.error("Error fetching notifications", error);
    throw error;
  }
};

// Mark notification as read
export const markNotificationRead = async (id) => {
  try {
    const token = sessionStorage.getItem("token");

    const res = await axios.put(
      BASE_URL + `/notifications/${id}/read`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    return res.data;
  } catch (error) {
    console.error("Error marking notification as read", error);
    throw error;
  }
};

export const getContactMessageById = async (id) => {
  const token = sessionStorage.getItem("token");

  const res = await axios.get(BASE_URL + `/notifications/message/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  return res.data;
};

export const approveSchedule = (scheduleId) => {
  const token = sessionStorage.getItem("token");
  return axios.put(
    `${BASE_URL}/schedule/approve/${scheduleId}`,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );
};
export const updateProfile = async (userData, userId) => {
  const token = sessionStorage.getItem("token");
  const res = await axios.put(`${BASE_URL}/auth/admin/edit-user/${userId}`, userData, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.data;
};

export const getMyQuotationCount = async () => {
  const token = sessionStorage.getItem("token");

  const res = await axios.get(BASE_URL + `/quotations/count/quotaionCount`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return res.data;
};

export const removeCalendarSync = async (quotationId) => {
  const token = sessionStorage.getItem("token");

  const res = await axios.delete(
    `${BASE_URL}/quotations/${quotationId}/calendar-sync`,

    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  return res.data;
};

export const sendQuotationWhatsAppAlert = async (quotationId, weekNumber) => {
  const token = sessionStorage.getItem("token");
  const res = await axios.post(
    `${BASE_URL}/quotations/${quotationId}/whatsapp-alert`,
    { weekNumber },
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  return res.data;
};

export const getCropDatawithBillStatus = async () => {
  try {
    const res = await axios.get(`${BASE_URL}/crop/with-bill-status`);
    if (res) {
      return res.data;
    }
    return res;
  } catch (error) {
    console.error("Error ", error);
    return error;
  }
};
