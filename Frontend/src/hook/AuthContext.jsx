import React, { createContext, useContext } from "react";

const AuthContext = createContext();

// Dummy user data
const dummyUser = {
  id: 1,
  name: "Admin",
  email: "admin@swish.global",
  role: "admin",
};

export function AuthProvider({ children }) {
  // No login/logout needed, user is always "logged in"
  return (
    <AuthContext.Provider
      value={{
        authUser: dummyUser,
        token: "dummy-token",
        login: async () => ({ success: true, user: dummyUser }),
        logout: () => {},
        apiFetch: async (url, options = {}) => fetch(url, options),
        loading: false,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
