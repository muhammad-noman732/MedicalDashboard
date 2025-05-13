import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { useDispatch } from "react-redux";
import { auth, signInWithGoogle } from "../../lib/firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile
} from "firebase/auth";
import { apiRequest } from "@/lib/queryClient";
import { setUser } from "../../store/authSlice";

// Form validation schemas
const loginSchema = z.object({
  email: z.string().email("Valid email required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  remember: z.boolean().optional()
});

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Valid email required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["patient", "doctor"])
});

export function AuthModal() {
  const [activeTab, setActiveTab] = useState("login");
  const { toast } = useToast();
  const dispatch = useDispatch();
  
  // Login form
  const loginForm = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      remember: false
    }
  });
  
  // Register form
  const registerForm = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: "patient"
    }
  });
  
  const handleLogin = async (data) => {
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        data.email,
        data.password
      );
      
      // After successful login, check user role and fetch related data
      const user = userCredential.user;
      
      // Make an API call to get user details
      try {
        const response = await apiRequest("GET", "/api/users/me");
        const userData = await response.json();
        
        dispatch(setUser({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || userData.name,
          photoURL: user.photoURL,
          role: userData.role,
          id: userData.id
        }));
        
        toast({
          title: "Login successful",
          description: `Welcome back, ${userData.name}!`,
        });
      } catch (error) {
        console.error("Error fetching user data:", error);
        toast({
          variant: "destructive",
          title: "Error fetching user data",
          description: "There was a problem fetching your account details."
        });
      }
    } catch (error) {
      console.error("Login error:", error);
      toast({
        variant: "destructive",
        title: "Login failed",
        description: error.message || "Invalid email or password"
      });
    }
  };
  
  const handleGoogleSignIn = async () => {
    try {
      const result = await signInWithGoogle();
      const user = result.user;
      
      // Check if user exists in our database
      try {
        const response = await apiRequest("GET", "/api/users/me");
        const userData = await response.json();
        
        dispatch(setUser({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          role: userData.role,
          id: userData.id
        }));
        
        toast({
          title: "Login successful",
          description: `Welcome, ${user.displayName}!`,
        });
      } catch (error) {
        // User doesn't exist in our system yet, create them as a patient
        try {
          await apiRequest("POST", "/api/auth/register", {
            uid: user.uid,
            name: user.displayName,
            email: user.email,
            role: "patient"
          });
          
          dispatch(setUser({
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            role: "patient"
          }));
          
          toast({
            title: "Registration successful",
            description: `Welcome to MediConnect, ${user.displayName}!`,
          });
        } catch (regError) {
          console.error("Error registering Google user:", regError);
          toast({
            variant: "destructive",
            title: "Registration error",
            description: "There was a problem creating your account."
          });
        }
      }
    } catch (error) {
      console.error("Google sign-in error:", error);
      toast({
        variant: "destructive",
        title: "Google sign-in failed",
        description: error.message || "There was a problem signing in with Google."
      });
    }
  };
  
  const handleRegister = async (data) => {
    try {
      // Create user in Firebase
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        data.email,
        data.password
      );
      
      // Update profile with name
      await updateProfile(userCredential.user, {
        displayName: data.name
      });
      
      // Register user in our backend
      try {
        await apiRequest("POST", "/api/auth/register", {
          uid: userCredential.user.uid,
          name: data.name,
          email: data.email,
          role: data.role
        });
        
        dispatch(setUser({
          uid: userCredential.user.uid,
          email: userCredential.user.email,
          displayName: data.name,
          role: data.role
        }));
        
        toast({
          title: "Registration successful",
          description: `Welcome to MediConnect, ${data.name}!`,
        });
      } catch (error) {
        console.error("Backend registration error:", error);
        toast({
          variant: "destructive",
          title: "Registration error",
          description: "Your account was created but there was a problem with setting up your profile."
        });
      }
    } catch (error) {
      console.error("Firebase registration error:", error);
      toast({
        variant: "destructive",
        title: "Registration failed",
        description: error.message || "There was a problem creating your account."
      });
    }
  };
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">
            {activeTab === "login" ? "Login" : "Register"}
          </h2>
        </div>
        
        <div className="flex border-b mb-6">
          <button 
            className={`px-4 py-2 font-medium ${
              activeTab === "login" 
                ? "border-b-2 border-primary text-primary" 
                : "text-gray-500"
            }`}
            onClick={() => setActiveTab("login")}
          >
            Login
          </button>
          <button 
            className={`px-4 py-2 font-medium ${
              activeTab === "register" 
                ? "border-b-2 border-primary text-primary" 
                : "text-gray-500"
            }`}
            onClick={() => setActiveTab("register")}
          >
            Register
          </button>
        </div>
        
        {/* Login Form */}
        {activeTab === "login" && (
          <form onSubmit={loginForm.handleSubmit(handleLogin)}>
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-medium mb-2" htmlFor="email">
                Email
              </label>
              <input 
                className={`w-full px-3 py-2 border ${
                  loginForm.formState.errors.email 
                    ? "border-red-500" 
                    : "border-gray-300"
                } rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent`}
                type="email" 
                id="email" 
                placeholder="Your email" 
                {...loginForm.register("email")}
              />
              {loginForm.formState.errors.email && (
                <p className="mt-1 text-xs text-red-500">
                  {loginForm.formState.errors.email.message}
                </p>
              )}
            </div>
            
            <div className="mb-6">
              <label className="block text-gray-700 text-sm font-medium mb-2" htmlFor="password">
                Password
              </label>
              <input 
                className={`w-full px-3 py-2 border ${
                  loginForm.formState.errors.password 
                    ? "border-red-500" 
                    : "border-gray-300"
                } rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent`}
                type="password" 
                id="password" 
                placeholder="Your password" 
                {...loginForm.register("password")}
              />
              {loginForm.formState.errors.password && (
                <p className="mt-1 text-xs text-red-500">
                  {loginForm.formState.errors.password.message}
                </p>
              )}
            </div>
            
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center">
                <input 
                  type="checkbox" 
                  id="remember" 
                  className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded" 
                  {...loginForm.register("remember")}
                />
                <label htmlFor="remember" className="ml-2 block text-sm text-gray-700">
                  Remember me
                </label>
              </div>
              <a href="#" className="text-sm text-primary hover:text-primary-dark">
                Forgot password?
              </a>
            </div>
            
            <button 
              type="submit" 
              className="w-full bg-primary hover:bg-primary-dark text-white font-medium py-2 px-4 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-light focus:ring-opacity-50"
              disabled={loginForm.formState.isSubmitting}
            >
              {loginForm.formState.isSubmitting ? "Signing in..." : "Sign In"}
            </button>
            
            <div className="mt-6">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">Or continue with</span>
                </div>
              </div>
              
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="mt-4 w-full flex items-center justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
              >
                <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24" width="24" height="24" xmlns="http://www.w3.org/2000/svg">
                  <g transform="matrix(1, 0, 0, 1, 27.009001, -39.238998)">
                    <path fill="#4285F4" d="M -3.264 51.509 C -3.264 50.719 -3.334 49.969 -3.454 49.239 L -14.754 49.239 L -14.754 53.749 L -8.284 53.749 C -8.574 55.229 -9.424 56.479 -10.684 57.329 L -10.684 60.329 L -6.824 60.329 C -4.564 58.239 -3.264 55.159 -3.264 51.509 Z"/>
                    <path fill="#34A853" d="M -14.754 63.239 C -11.514 63.239 -8.804 62.159 -6.824 60.329 L -10.684 57.329 C -11.764 58.049 -13.134 58.489 -14.754 58.489 C -17.884 58.489 -20.534 56.379 -21.484 53.529 L -25.464 53.529 L -25.464 56.619 C -23.494 60.539 -19.444 63.239 -14.754 63.239 Z"/>
                    <path fill="#FBBC05" d="M -21.484 53.529 C -21.734 52.809 -21.864 52.039 -21.864 51.239 C -21.864 50.439 -21.724 49.669 -21.484 48.949 L -21.484 45.859 L -25.464 45.859 C -26.284 47.479 -26.754 49.299 -26.754 51.239 C -26.754 53.179 -26.284 54.999 -25.464 56.619 L -21.484 53.529 Z"/>
                    <path fill="#EA4335" d="M -14.754 43.989 C -12.984 43.989 -11.404 44.599 -10.154 45.789 L -6.734 42.369 C -8.804 40.429 -11.514 39.239 -14.754 39.239 C -19.444 39.239 -23.494 41.939 -25.464 45.859 L -21.484 48.949 C -20.534 46.099 -17.884 43.989 -14.754 43.989 Z"/>
                  </g>
                </svg>
                Google
              </button>
            </div>
          </form>
        )}
        
        {/* Register Form */}
        {activeTab === "register" && (
          <form onSubmit={registerForm.handleSubmit(handleRegister)}>
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-medium mb-2" htmlFor="register-name">
                Full Name
              </label>
              <input 
                className={`w-full px-3 py-2 border ${
                  registerForm.formState.errors.name 
                    ? "border-red-500" 
                    : "border-gray-300"
                } rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent`}
                type="text" 
                id="register-name" 
                placeholder="Your full name" 
                {...registerForm.register("name")}
              />
              {registerForm.formState.errors.name && (
                <p className="mt-1 text-xs text-red-500">
                  {registerForm.formState.errors.name.message}
                </p>
              )}
            </div>
            
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-medium mb-2" htmlFor="register-email">
                Email
              </label>
              <input 
                className={`w-full px-3 py-2 border ${
                  registerForm.formState.errors.email 
                    ? "border-red-500" 
                    : "border-gray-300"
                } rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent`}
                type="email" 
                id="register-email" 
                placeholder="Your email" 
                {...registerForm.register("email")}
              />
              {registerForm.formState.errors.email && (
                <p className="mt-1 text-xs text-red-500">
                  {registerForm.formState.errors.email.message}
                </p>
              )}
            </div>
            
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-medium mb-2" htmlFor="register-password">
                Password
              </label>
              <input 
                className={`w-full px-3 py-2 border ${
                  registerForm.formState.errors.password 
                    ? "border-red-500" 
                    : "border-gray-300"
                } rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent`}
                type="password" 
                id="register-password" 
                placeholder="Create a password" 
                {...registerForm.register("password")}
              />
              {registerForm.formState.errors.password && (
                <p className="mt-1 text-xs text-red-500">
                  {registerForm.formState.errors.password.message}
                </p>
              )}
            </div>
            
            <div className="mb-6">
              <label className="block text-gray-700 text-sm font-medium mb-2" htmlFor="role">
                Register as
              </label>
              <select 
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                id="role" 
                {...registerForm.register("role")}
              >
                <option value="patient">Patient</option>
                <option value="doctor">Doctor (Requires Approval)</option>
              </select>
              {registerForm.formState.errors.role && (
                <p className="mt-1 text-xs text-red-500">
                  {registerForm.formState.errors.role.message}
                </p>
              )}
            </div>
            
            <button 
              type="submit" 
              className="w-full bg-primary hover:bg-primary-dark text-white font-medium py-2 px-4 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-light focus:ring-opacity-50"
              disabled={registerForm.formState.isSubmitting}
            >
              {registerForm.formState.isSubmitting ? "Creating Account..." : "Create Account"}
            </button>
            
            <div className="mt-6">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">Or continue with</span>
                </div>
              </div>
              
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="mt-4 w-full flex items-center justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
              >
                <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24" width="24" height="24" xmlns="http://www.w3.org/2000/svg">
                  <g transform="matrix(1, 0, 0, 1, 27.009001, -39.238998)">
                    <path fill="#4285F4" d="M -3.264 51.509 C -3.264 50.719 -3.334 49.969 -3.454 49.239 L -14.754 49.239 L -14.754 53.749 L -8.284 53.749 C -8.574 55.229 -9.424 56.479 -10.684 57.329 L -10.684 60.329 L -6.824 60.329 C -4.564 58.239 -3.264 55.159 -3.264 51.509 Z"/>
                    <path fill="#34A853" d="M -14.754 63.239 C -11.514 63.239 -8.804 62.159 -6.824 60.329 L -10.684 57.329 C -11.764 58.049 -13.134 58.489 -14.754 58.489 C -17.884 58.489 -20.534 56.379 -21.484 53.529 L -25.464 53.529 L -25.464 56.619 C -23.494 60.539 -19.444 63.239 -14.754 63.239 Z"/>
                    <path fill="#FBBC05" d="M -21.484 53.529 C -21.734 52.809 -21.864 52.039 -21.864 51.239 C -21.864 50.439 -21.724 49.669 -21.484 48.949 L -21.484 45.859 L -25.464 45.859 C -26.284 47.479 -26.754 49.299 -26.754 51.239 C -26.754 53.179 -26.284 54.999 -25.464 56.619 L -21.484 53.529 Z"/>
                    <path fill="#EA4335" d="M -14.754 43.989 C -12.984 43.989 -11.404 44.599 -10.154 45.789 L -6.734 42.369 C -8.804 40.429 -11.514 39.239 -14.754 39.239 C -19.444 39.239 -23.494 41.939 -25.464 45.859 L -21.484 48.949 C -20.534 46.099 -17.884 43.989 -14.754 43.989 Z"/>
                  </g>
                </svg>
                Google
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
