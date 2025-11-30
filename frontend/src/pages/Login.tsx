import React, { useState } from "react";
import { loginApi, registerApi } from "../api/authApi";
import { useAppDispatch } from "../store/hooks";
import { setToken, setUser } from "../store/slices/authSlice";
import { useNavigate } from "react-router-dom";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  const [loading, setLoading] = useState(false);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      let res;
      if (isRegistering) {
        if (!name.trim()) {
          alert("Name is required");
          setLoading(false);
          return;
        }
        res = await registerApi({ name, email, password });
      } else {
        res = await loginApi({ email, password });
      }
      dispatch(setToken(res.token));
      dispatch(setUser({ name: res.name, email: res.email }));
      navigate("/");
    } catch (err: any) {
      alert(err?.response?.data?.message || (isRegistering ? "Registration failed" : "Login failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="glass rounded-2xl shadow-2xl p-8 backdrop-blur-xl">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl mb-4 shadow-lg">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h2 className="text-3xl font-bold text-gray-800 mb-2">
              {isRegistering ? "Create Account" : "Welcome Back"}
            </h2>
            <p className="text-gray-600">
              {isRegistering ? "Start collaborating on notes" : "Sign in to continue"}
            </p>
          </div>

          <form onSubmit={submit} className="space-y-5">
        {isRegistering && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
          <input 
            value={name} 
            onChange={(e) => setName(e.target.value)} 
                  placeholder="John Doe" 
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white" 
            required
          />
              </div>
        )}
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
        <input 
          value={email} 
          onChange={(e) => setEmail(e.target.value)} 
                placeholder="you@example.com" 
          type="email"
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white" 
          required
        />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
        <input 
          value={password} 
          onChange={(e) => setPassword(e.target.value)} 
                placeholder="••••••••" 
          type="password" 
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white" 
          required
        />
            </div>
            
            <button 
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  {isRegistering ? "Creating Account..." : "Signing In..."}
                </span>
              ) : (
                isRegistering ? "Create Account" : "Sign In"
              )}
        </button>
            
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">or</span>
              </div>
            </div>
            
        <button
          type="button"
          onClick={() => {
            setIsRegistering(!isRegistering);
            setName("");
            setEmail("");
            setPassword("");
          }}
              className="w-full text-gray-700 py-2 rounded-xl font-medium hover:bg-gray-50 transition-colors"
        >
              {isRegistering ? (
                <span>Already have an account? <span className="text-blue-600 font-semibold">Sign In</span></span>
              ) : (
                <span>Don't have an account? <span className="text-blue-600 font-semibold">Sign Up</span></span>
              )}
        </button>
      </form>
        </div>
      </div>
    </div>
  );
}
