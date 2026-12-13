"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/ui/Input";
import { FaBuilding } from "react-icons/fa";
import Link from "next/link";
import { createBusiness } from "@/lib/api/super-admin/business";
import { createUser } from "@/lib/api/user";
import { cn } from "@/lib/utils";
import { useForm, SubmitHandler } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import {
  businessValidationSchema,
  BusinessFormValues,
  InstitutionType,
} from "./businessValidation";
import { IoChevronBackCircleOutline } from "react-icons/io5";
// import { IoPlaySkipBackCircle } from "react-icons/io5";
import Toast from "@/components/ui/Toast";
import { toast } from "react-hot-toast";
export default function BusinessCreatePage() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
    reset,
  } = useForm<BusinessFormValues>({
    resolver: yupResolver(businessValidationSchema),
    defaultValues: {
      name: "",
      institution_type: "",
      institution_code: "",
      registration_number: "",
      email: "",
      phone: "",
      alternate_phone: "",
      website: "",
      address: "",
      city: "",
      province: "",
      postal_code: "",
      municipality: "",
    },
  });

  const institutionType = watch("institution_type");

  // const handleInputChange = (
  //   e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  // ) => {
  //   const { name, value } = e.target;
  //   setValue(name as keyof BusinessFormValues, value);
  // };

  // const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
  //   setValue('institution_type', e.target.value);
  // };

  const onSubmit: SubmitHandler<BusinessFormValues> = async (data) => {
    try {
      const businessRes = await createBusiness({
        name: data.name,
        institution_type: data.institution_type,
        institution_code: data.institution_code,
        registration_number: data.registration_number,
        email: data.email,
        phone: data.phone,
        alternate_phone: data.alternate_phone,
        website: data.website,
        address: data.address,
        city: data.city,
        province: data.province,
        postal_code: data.postal_code,
        municipality: data.municipality,
        is_active: true,
      });

      // Extract business/tenant ID from response
      const businessId = businessRes?.result?.id || businessRes?.id;
      if (businessId) {
        await createUser({
          name: data.name,
          login: data.email, // or another unique identifier
          password: "admin@123", // default password, should be changed later
          email: data.email,
          user_type: "SCHOOL_ADMIN",
          tenant: businessId,
          role: "School Admin",
        });
        toast.custom((t: any) => (
          <Toast
            type="success"
            message="Business created successfully!"
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      }
      router.push("/super-admin/business");
      reset();
    } catch (err: any) {
      const errorMsg = err?.message || err?.error?.message || "";

      // More flexible patterns that handle both formats
      const hasInstitutionCodeError = /institution.?code/i.test(errorMsg);
      const hasRegistrationNumberError = /registration.?number/i.test(errorMsg);
      const hasEmailError = /email/i.test(errorMsg);

      if (hasInstitutionCodeError && hasRegistrationNumberError) {
        toast.custom((t: any) => (
          <Toast
            type="error"
            message="Institution code and registration number are same"
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      } else if (hasInstitutionCodeError) {
        toast.custom((t: any) => (
          <Toast
            type="error"
            message="Institution code already exist"
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      } else if (hasRegistrationNumberError) {
        toast.custom((t: any) => (
          <Toast
            type="error"
            message="Registration number already exist"
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      } else if (hasEmailError) {
        toast.custom((t: any) => (
          <Toast
            type="error"
            message="Business Email already exist!"
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      } else if (
        /unique constraint|already exist|duplicate/.test(errorMsg.toLowerCase())
      ) {
        toast.custom((t: any) => (
          <Toast
            type="error"
            message="Business already exist!"
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      } else {
        toast.custom((t: any) => (
          <Toast
            type="error"
            message="Failed to create business."
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      }

      console.error("Business creation error:", err);
    }
  };
  return (
    <div>
      {/* Top Heading and Breadcrumbs */}

      {/* Card */}
      <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center p-4">
            <div className="bg-blue-light text-blue rounded-full p-3 mr-4">
              <FaBuilding size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
                Create Business
              </h2>
              <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
                <div>
                  {/* <h1 className="text-3xl font-bold text-gray-800">Business</h1> */}
                  <nav className="text-sm mt-1 text-gray-500 flex items-center gap-1">
                    <Link
                      href="/super-admin/business"
                      className="hover:underline text-blue"
                    >
                      Business
                    </Link>
                    <span className="mx-1">&#62;&#62;</span>
                    <span className="text-gray-400  font-heading">Create</span>
                  </nav>
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-end mb-6 p-2">
            <button
              className="text-blue"
              onClick={() => router.push("/super-admin/business")}
            >
              <IoChevronBackCircleOutline size={28} />
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="max-w-screen-2xl w-full p-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 w-full">
            <FormField label="Institution Type" required>
              <select
                {...register("institution_type")}
                className={cn(
                  "w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500",
                  !watch("institution_type") && "text-gray-400"
                )}
                required
              >
                <option className="text-sm text-gray-400 " value="">
                  Select Institution Type
                </option>
                {Object.values(InstitutionType).map((type) => (
                  <option key={type} value={type} className="text-black">
                    {type}
                  </option>
                ))}
              </select>
              {errors.institution_type && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.institution_type.message}
                </p>
              )}
            </FormField>
            <FormField label="Institution Name" required>
              <Input
                {...register("name")}
                error={errors.name?.message}
                required
                className="w-full min-w-0"
              />
            </FormField>
            <FormField label="Institution Code" required>
              <Input
                {...register("institution_code")}
                error={errors.institution_code?.message}
                required
                className="w-full min-w-0"
              />
            </FormField>
            <FormField label="Registration Number" required>
              <Input
                {...register("registration_number")}
                error={errors.registration_number?.message}
                required
                className="w-full min-w-0"
              />
            </FormField>
            <FormField label="Email" required>
              <Input
                {...register("email")}
                error={errors.email?.message}
                type="email"
                required
                className="w-full min-w-0"
              />
            </FormField>
            <FormField label="Contact Number" required>
              <Input
                {...register("phone")}
                error={errors.phone?.message}
                required
                className="w-full min-w-0"
              />
            </FormField>
            <FormField label="Alternate Contact Number">
              <Input
                {...register("alternate_phone")}
                error={errors.alternate_phone?.message}
                className="w-full min-w-0"
              />
            </FormField>
            <FormField label="Website URL">
              <Input
                {...register("website")}
                error={errors.website?.message}
                className="w-full min-w-0"
              />
            </FormField>
            <FormField label="Address" required>
              <textarea
                {...register("address")}
                required
                className="w-full border border-input border-gray-300 bg-transparent rounded-md shadow-sm px-3 py-2"
                rows={2}
              />
              {errors.address && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.address.message}
                </p>
              )}
            </FormField>
            <FormField label="City" required>
              <Input
                {...register("city")}
                error={errors.city?.message}
                required
                className="w-full min-w-0"
              />
            </FormField>
            <FormField label="Province" required>
              <Input
                {...register("province")}
                error={errors.province?.message}
                required
                className="w-full min-w-0"
              />
            </FormField>
            <FormField label="Postal Code" required>
              <Input
                {...register("postal_code")}
                error={errors.postal_code?.message}
                required
                className="w-full min-w-0"
              />
            </FormField>
            <FormField label="Municipality" required>
              <Input
                {...register("municipality")}
                error={errors.municipality?.message}
                required
                className="w-full min-w-0"
              />
            </FormField>
          </div>
          <div className="md:col-span-2 flex justify-end gap-2 mt-8">
            <button
              type="submit"
              className="mt-4 bg-blue text-white px-6 py-2 rounded-md"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Creating..." : "Submit"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
