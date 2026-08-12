const getHeaders = (customHeaders?: HeadersInit): Headers => {
  const token = localStorage.getItem('token');
  const userJson = localStorage.getItem('user');

  let headers = new Headers(customHeaders || {});

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (userJson) {
    try {
      const user = JSON.parse(userJson);
      if (user) {
        const uId = user._id || user.id;
        if (uId && !headers.has('x-user-id')) {
          headers.set('x-user-id', uId);
        }
        if (user.email && !headers.has('x-user-email')) {
          headers.set('x-user-email', user.email);
        }
        if (user.role && !headers.has('x-user-role')) {
          headers.set('x-user-role', user.role);
        }
      }
    } catch (e) {}
  }

  return headers;
};

const handleResponse = async (res: Response) => {
  if (!res.ok) {
    let errorMsg = `API Error: ${res.statusText}`;
    try {
      const errorJson = await res.clone().json();
      errorMsg = errorJson.error || errorJson.message || errorMsg;
    } catch (e) {}
    throw new Error(errorMsg);
  }

  try {
    const data = await res.json();
    if (data && typeof data === 'object' && data.success === true && 'data' in data) {
      return data.data; // Unwrap standardized responses
    }
    return data;
  } catch (e) {
    return null; // Handle empty responses (like 204 No Content)
  }
};

export const apiClient = {
  async get(url: string, customHeaders?: HeadersInit) {
    const res = await fetch(url, {
      method: "GET",
      headers: getHeaders(customHeaders),
      credentials: 'include'
    });
    return handleResponse(res);
  },

  async post(url: string, body: any, customHeaders?: HeadersInit) {
    const isFormData = body instanceof FormData;
    
    // Only set application/json if it's NOT a file upload
    const baseHeaders: any = {};
    if (!isFormData) {
      baseHeaders["Content-Type"] = "application/json";
    }

    const res = await fetch(url, {
      method: "POST",
      headers: getHeaders({ ...baseHeaders, ...customHeaders }),
      // Do not stringify FormData
      body: isFormData ? body : JSON.stringify(body), 
      credentials: 'include'
    });
    return handleResponse(res);
  },

  async put(url: string, body: any, customHeaders?: HeadersInit) {
    const isFormData = body instanceof FormData;
    
    const baseHeaders: any = {};
    if (!isFormData) {
      baseHeaders["Content-Type"] = "application/json";
    }

    const res = await fetch(url, {
      method: "PUT",
      headers: getHeaders({ ...baseHeaders, ...customHeaders }),
      body: isFormData ? body : JSON.stringify(body),
      credentials: 'include'
    });
    return handleResponse(res);
  },

  async patch(url: string, body: any, customHeaders?: HeadersInit) {
    const isFormData = body instanceof FormData;
    
    const baseHeaders: any = {};
    if (!isFormData) {
      baseHeaders["Content-Type"] = "application/json";
    }

    const res = await fetch(url, {
      method: "PATCH",
      headers: getHeaders({ ...baseHeaders, ...customHeaders }),
      body: isFormData ? body : JSON.stringify(body),
      credentials: 'include'
    });
    return handleResponse(res);
  },

  async delete(url: string, customHeaders?: HeadersInit) {
    const res = await fetch(url, {
      method: "DELETE",
      headers: getHeaders(customHeaders),
      credentials: 'include'
    });
    return handleResponse(res);
  }
};

export default apiClient;