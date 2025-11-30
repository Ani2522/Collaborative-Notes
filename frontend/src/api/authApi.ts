import API from "./axiosClient";

export const loginApi = async (payload: { email: string; password: string }) => {
  const res = await API.post("/auth/login", payload);
  return res.data;
};

export const registerApi = async (payload: { name: string; email: string; password: string }) => {
  const res = await API.post("/auth/register", payload);
  return res.data;
};
