"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/lib/context/AuthContext";
import { trytonApiCall } from "@/lib/utils";
import { useTenantStore } from "@/lib/store/tenantStore";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { getModuleActionsByModule } from "@/components/layout/sidebar/sidebarUtils";

const LoginPage: React.FC = () => {
  const [formData, setFormData] = useState({
    userName: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [formErrors, setFormErrors] = useState<{
    userName?: string;
    password?: string;
  }>({});
  const router = useRouter();
  const { login } = useAuth();
  const { setTenant, setAllTenants } = useTenantStore();

  interface TenantData {
    id : number;
    name : string;
    email : string;
    is_active : boolean;
    currency : string;
    currency_symbol : string;
    timezone : string;
    current_session : {
      id : number;
    };
    is_base_branch : boolean;
    address?: string;
    phone? : string;
    website? : string;
    institution_code? : string;
    city? : string;
    province? : string;
    postal_code? : string;
    municipality? : string;
    country? : string;
    sub_branches? : TenantData[];
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setFormErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const toggleShowPassword = () => {
    setShowPassword((prev) => !prev);
  };

  const validateForm = () => {
    const errors: { userName?: string; password?: string } = {};
    if (!formData.userName.trim()) {
      errors.userName = "Username is required";
    }
    if (!formData.password) {
      errors.password = "Password is required";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  async function fetchUserById(userId: number) {
    const body = {
      jsonrpc: "2.0",
      method: "model.res.user.get_user_with_permissions",
      id: 3,
      params: [
        [userId],
        [
          "id",
          "name",
          "email",
          "login",
          "user_type",
          "role.name",
          "role.id",
          "tenant.id",
          "tenant.email",
          "tenant.website",
          "tenant.phone",
          "tenant.name",
          "tenant.address",
          "tenant.currency",
          "tenant.is_active",
          "tenant.currency_symbol",
          "student.id",
          "student.class_",
          "student.section",
          "uploaded_files_count",
          "uploaded_files_total_size",
          "current_session.id",
          "parent.students.id",        
          "parent.students.class_",
          "parent.students.section",
          // "parent",
          "staff",
          "tenant.academic_year.id",
        ],
        {},
      ],
    };
    const res = await trytonApiCall(body);
    if (res && res.length > 0) {
      return res;
    }
    throw new Error("User not found");
  }
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!validateForm()) {
      return;
    }
    setLoading(true);
    try {
      const payload = {
        method: "common.db.login",
        params: [formData.userName, { password: formData.password }],
      };

      // === Calling Login API
      const data = await trytonApiCall(payload);
      if (data && data.length >= 2) {
        const token = btoa(`${formData.userName}:${data[0]}:${data[1]}`);

        // === Common local storage settings for all Roles from Login API
        localStorage.setItem("authToken", token);
        localStorage.setItem("userId", String(data[0]));
        localStorage.setItem("sessionId", String(data[1]));
        localStorage.setItem("isAuthenticated", "true");

        // === Fetch User data along with permissions
        let userResponse;
        let user;
        try {
          userResponse = await fetchUserById(data[0]);
          
          // === Setting permissions in local storage for each user
          localStorage.setItem("userPermissions", JSON.stringify(userResponse));

          user = userResponse && userResponse.length > 0 ? userResponse[0] : null;
          
          // Validate that user data was successfully fetched
          if (!user) {
            throw new Error("User data not found in response");
          }
        } catch (err) {
          console.error("Failed to fetch user data:", err);
          
          // Clear localStorage items that were set before the error
          localStorage.removeItem("authToken");
          localStorage.removeItem("userId");
          localStorage.removeItem("sessionId");
          localStorage.removeItem("isAuthenticated");
          localStorage.removeItem("userPermissions");
          
          // Show error message
          const errorMessage = "Error getting user data. Try logging in again.";
          setError(errorMessage);
          setLoading(false);
          return;
        }

        try{
          if(user){
            // === Setting AuthContext for All Users and Roles
            login(user, token, String(data[1]), formData.userName);

            // === Setting fiLeSize key and userEmail for all Roles
            localStorage.setItem("fileSize", user.uploaded_files_total_size);
            const userEmail = user.email || user.login || formData.userName;
            localStorage.setItem("userEmail", userEmail);

            if(!user["role."]){
              setError("No Role Data Found, Try logging in again");
              setLoading(false);
              return;
            }

            // === Setting Product Role key for All users
            const productRole = user["role."]?.name;
            localStorage.setItem("productRole", productRole)

          }
        }catch(err){
          console.error(err);
          setError("No User Data Found, Try logging in again");
          setLoading(false);
          return;
        }


        // MULTI BRANCH LOGIC:  === Handling Multi Branch tenant settings for Super Admin
        if(user && user["role."]?.name === "Super Admin"){
            //handling Multi Branch tenant settings

          try{
            if(!user.base_branch){
              throw new Error ("Base Branch Not Found");
            }

            const baseBranchData : TenantData = user.base_branch;

            // === Handling Zustand store with tenant data for Super Admin Login
            if (baseBranchData) {
              setTenant({
                id: baseBranchData.id,
                name: baseBranchData.name,
                email: baseBranchData.email,
                current_session_id : baseBranchData.current_session.id,
                currency : baseBranchData.currency,
                currency_symbol : baseBranchData.currency_symbol,
                is_base_branch : baseBranchData.is_base_branch,
                is_active : baseBranchData.is_active
              });
            }

            // === Combine base branch and sub branches into allTenants
            const allTenantsArray = [];
            
            // Add base branch first
            allTenantsArray.push({
              id: baseBranchData.id,
              name: baseBranchData.name,
              email: baseBranchData.email,
              current_session_id: baseBranchData.current_session.id,
              currency: baseBranchData.currency,
              currency_symbol: baseBranchData.currency_symbol,
              is_base_branch: baseBranchData.is_base_branch,
              institution_code: baseBranchData.institution_code,
              city: baseBranchData.city,
              address: baseBranchData.address,
              phone: baseBranchData.phone,
              website: baseBranchData.website,
              is_active: baseBranchData.is_active
            });

            // Add sub branches if they exist
            if(baseBranchData.sub_branches){
              const subBranches = baseBranchData.sub_branches.map(tenant => ({
                id: tenant.id,
                name: tenant.name,
                email: tenant.email,
                current_session_id: tenant.current_session.id,
                currency: tenant.currency,
                currency_symbol: tenant.currency_symbol,
                is_base_branch: tenant.is_base_branch,
                institution_code: tenant.institution_code,
                city: tenant.city,
                address: tenant.address,
                phone: tenant.phone,
                website: tenant.website,
                is_active: tenant.is_active
              }));
              allTenantsArray.push(...subBranches);
            }

            setAllTenants(allTenantsArray);

          } catch(err){
            console.error(err);
            setError("No Base Branch Found, Try logging in again");
            setLoading(false);
            return;
          }finally{
            setLoading(false)
          }

        }else{
          // === Handling local storage and tenant settings for other roles

            // === Setting TenantData except for Product Super Admin and Product Admin
            if (user["role."]?.name !== "Product Super Admin" || user["role."]?.name !== "Product Admin") {

              // === Handling tenantIds key, schoolName, currentSession and currency Store

              if(user["tenant."]){

                // === Fallbacks for getting current_session
                const currentSessionId =
                  user.current_session.id
                  ?? user["tenant."]?.academic_year?.id
                  ?? user.base_branch?.current_session?.id
                  ?? null;

              // === Adding current Tenant in Zustand Store
                setTenant({
                  id: user["tenant."]?.id,
                  name: user["tenant."]?.name,
                  email: user["tenant."]?.email,
                  current_session_id : currentSessionId,
                  currency : user["tenant."]?.currency,
                  currency_symbol : user["tenant."]?.currency_symbol,
                  is_base_branch : user["tenant."]?.is_base_branch,
                  is_active : user["tenant."]?.is_active
                })
                

                setAllTenants([]);

              }else{
                setError("No tenant Data Found, Try logging in again");
                setLoading(false);
                return;
              }
            }

            // === Setting Staff Id if role is Staff
            if (user.staff) {
              localStorage.setItem("staffId", user.staff);
            }

            // === Setting Student key if role is student
            if (user["student."]?.id) {
              const studentId = user["student."].id;
              localStorage.setItem("student", studentId);
            }

            // == Fetching Student Subjects for Student Role
            if (
              user &&
              user.user_type === "SCHOOL_STUDENT" &&
              user["student."].class_
            ) {
              try {
                const classId = user["student."].class_.id;
                const sectionId = user["student."].section.id;
                localStorage.setItem("classId", String(classId));
                localStorage.setItem("sectionId", String(sectionId));
                localStorage.setItem("studentId", user?.["student."]?.id);
    
                const subjectPayload = {
                  jsonrpc: "2.0",
                  method: "model.school.subject_group.search_read",
                  id: 2,
                  params: [
                    [["class_", "=", classId]],
                    0,
                    null,
                    null,
                    ["id", "subjects.name", "subjects", "name"],
                    {},
                  ],
                };
                const subjectResponse = await trytonApiCall(subjectPayload);
                if (subjectResponse && subjectResponse.length > 0) {
                  localStorage.setItem(
                    "studentSubjects",
                    JSON.stringify(subjectResponse)
                  );
                }
              } catch (error) {
                console.error("Failed to fetch student subjects:", error);
              }
            }
        }

        // === Safety check: Ensure user exists before redirecting
        if (!user) {
          setError("User data is missing. Try logging in again.");
          setLoading(false);
          return;
        }

        // === Redirecting to Dashboard based on user role
        if (
          user["role."]?.name === "Product Super Admin"
        ) {
          router.push("/super-admin/business");
        } else if(user["role."]?.name === "Product Admin"){
          //check from userPermission from localstorage if the user has permission to view which moduule
          const businessActions = getModuleActionsByModule("Business");
          const adminActions = getModuleActionsByModule("Product Admin");
          const canViewAdmins = adminActions.includes("VIEW");
          const canViewBusiness = businessActions.includes("VIEW");
          if(canViewBusiness){
            router.push("/super-admin/business");
          }else if(canViewAdmins){
            router.push("/super-admin/admins");
          }else{
            //no valid permission found
            setError("No valid permission found, Try logging in again");
            setLoading(false);
            return;
          }
        }
         else if (
          user?.user_type === "SCHOOL_STUDENT" ||
          user?.user_type === "SCHOOL_PARENT"
        ) {
          router.push("/school-admin/dashboard/Student");
        } else if (
          user?.user_type === "SCHOOL_TEACHER" ||
          ["accountant", "teacher", "receptionist", "librarian"].includes(
            (user?.role?.name || "").toLowerCase()
          )
        ) {
          router.push("/school-admin/dashboard/Staff");
        } else {
          router.push("/school-admin/dashboard/Admin");
        }
      } else {
        throw new Error("Invalid response format");
      }
    } catch {
      setError("Invalid username or password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // JSX
  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-[#4E99AD]/10 to-gray-100">
      <div className="max-w-md w-full space-y-6 p-8 bg-white rounded-xl shadow-lg">
        <div className="text-center">
          <Image
            src="/App-logo2.png"
            alt="School Management Logo"
            width={60}
            height={60}
            className="mx-auto object-contain"
            priority
          />
          <h1 className="mt-6 text-3xl font-extrabold text-gray-900">Log In</h1>
        </div>

        {error && (
          <div
            className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-md"
            role="alert"
          >
            <span className="block sm:inline">{error}</span>
          </div>
        )}

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            {/* Username */}
            <div>
              <label
                htmlFor="userName"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Username
              </label>
              <Input
                id="userName"
                name="userName"
                type="text"
                className={`appearance-none relative block w-full px-3 py-2 border ${
                  formErrors.userName ? "border-red-500" : "border-gray-300"
                } placeholder-gray-500 text-gray-900 rounded-md focus:outline-none 
                focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD] sm:text-sm 
                transition-colors duration-200`}
                placeholder="Enter your username"
                value={formData.userName}
                onChange={handleChange}
              />
              {formErrors.userName && (
                <p className="mt-1 text-sm text-red-600">
                  {formErrors.userName}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Password
              </label>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  className={`appearance-none relative block w-full px-3 py-2 border ${
                    formErrors.password ? "border-red-500" : "border-gray-300"
                  } placeholder-gray-500 text-gray-900 rounded-md focus:outline-none 
                  focus:ring-2 focus:ring-[#4E99AD] focus:border-[#4E99AD] sm:text-sm 
                  transition-colors duration-200`}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  aria-invalid={!!formErrors.password}
                  aria-describedby={formErrors.password ? "password-error" : undefined}
                />
                <button
                  type="button"
                  onClick={toggleShowPassword}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-gray-700"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              {formErrors.password && (
                <p id="password-error" className="mt-1 text-sm text-red-600">
                  {formErrors.password}
                </p>
              )}
            </div>
          </div>

          {/* Remember + Forgot */}
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <input
                id="remember-me"
                name="remember-me"
                type="checkbox"
                className="h-4 w-4 text-[#4E99AD] focus:ring-[#4E99AD] border-gray-300 rounded"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <label
                htmlFor="remember-me"
                className="ml-2 block text-sm text-gray-900"
              >
                Remember me
              </label>
            </div>

            {/* 🔹 Redirecting Forgot Password Link */}
            <div className="text-sm">
              <button
                type="button"
                onClick={() => router.push("/forget-password")}
                className="font-medium text-[#4E99AD] hover:text-[#4E99AD]/80"
              >
                Forgot your password?
              </button>
            </div>
          </div>

          {/* Sign In Button */}
          <div>
            <Button
              type="submit"
              disabled={loading}
              className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-[#4E99AD] hover:bg-[#4E99AD]/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#4E99AD] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  Loading...
                </div>
              ) : (
                "Sign In"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
