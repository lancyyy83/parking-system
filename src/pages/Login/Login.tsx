import { useState } from "react"
import { useNavigate } from "react-router-dom"
import axios from "axios"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Eye, EyeOff, Lock, Mail, Car } from "lucide-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  
  const navigate = useNavigate()

const handleLogin = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsLoading(true);
      setError("");

      try {
        const response = await axios.post("/api/auth/login", { email, password });
        const { token, user } = response.data;

        // 1. Save all data to sessionStorage
        sessionStorage.setItem("token", token);
        sessionStorage.setItem("userRole", user.role); 
        sessionStorage.setItem("userName", user.name);
        
        // ADD THIS: Save the permissions array as a JSON string!
        sessionStorage.setItem("permissions", JSON.stringify(user.permissions || [])); 
        
        if (user.id != null) sessionStorage.setItem("userId", String(user.id));

        // 2. Remove the hardcoded array. Just check if they have a role at all.
        if (user.role) {
          navigate("/dashboard");
        } else {
          setError(`Access denied: No role assigned to your account.`);
        }
        
      } catch (err: unknown) {
          setError("Invalid email or password. Please try again.");
      } finally {
        setIsLoading(false);
      }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-slate-50 p-6">
      <Card className="w-full max-w-md shadow-xl border-none ring-1 ring-gray-200">
        
        <CardHeader className="space-y-4 text-center p-8 pb-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-900 text-white shadow-lg rotate-3 hover:rotate-0 transition-transform duration-300">
            <Car size={28} />
          </div>
          <div className="space-y-2">
            <CardTitle className="text-3xl font-extrabold tracking-tight text-gray-900">
              Welcome Back
            </CardTitle>
            <CardDescription className="text-base text-gray-500">
              Enter your NKTIpark credentials below
            </CardDescription>
          </div>
        </CardHeader>

        <form onSubmit={handleLogin}>
          <CardContent className="px-8 space-y-6 pb-10">
            {error && (
              <div className="flex items-center gap-3 text-sm font-semibold text-red-600 p-4 bg-red-50 rounded-xl border border-red-100">
                <div className="h-2 w-2 rounded-full bg-red-600 animate-pulse" />
                {error}
              </div>
            )}

            <div className="space-y-3">
              <Label htmlFor="email" className="text-sm font-bold text-gray-700 ml-1">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  id="email"
                  type="email"
                  // Fixed: placeholders to gray and changed focus ring to light gray
                  className="h-12 pl-12 bg-gray-50/50 border-gray-200 focus:bg-white focus:ring-2 focus:ring-gray-200 focus:border-gray-300 transition-all rounded-xl placeholder:text-gray-400"
                  placeholder="admin@hospital.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between ml-1">
                <Label htmlFor="password" className="text-sm font-bold text-gray-700">
                  Password
                </Label>
                <button type="button" className="text-xs font-semibold text-gray-500 hover:text-gray-900">
                    Forgot?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  // Fixed: placeholders to gray and changed focus ring to light gray
                  className="h-12 pl-12 pr-12 bg-gray-50/50 border-gray-200 focus:bg-white focus:ring-2 focus:ring-gray-200 focus:border-gray-300 transition-all rounded-xl placeholder:text-gray-400"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>
          </CardContent>

          <CardFooter className="p-8 pt-10 border-t-0 border-none">
            <Button 
              className="w-full h-14 bg-gray-900 hover:bg-black text-lg font-bold rounded-xl shadow-lg transition-all active:scale-[0.99]" 
              type="submit" 
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="flex items-center gap-3">
                  <div className="h-5 w-5 animate-spin rounded-full border-3 border-white/20 border-t-white" />
                  Verifying...
                </div>
              ) : (
                "Sign In"
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}