"use client";
import React, { useState, useEffect, useRef } from "react";
import type { SubmitHandler } from "react-hook-form";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { Input } from "../ui/Input";
import { FormField } from "./FormField";
import { createVideoTutorial, updateVideoTutorial } from "@/lib/api/download-center/video-tutorial";
import {
  fetchClasses,
  fetchSectionIdsForClass,
  readClassSectionsByIds,
} from "@/lib/api/academics/classes";
import toast from "react-hot-toast";
import Toast from "@/components/ui/Toast";

interface FormValues {
  classId: number;
  sectionIds: number[];
  title: string;
  videoLink: string;
  description?: string;
  thumbnail?: FileList | null;
}

interface ClassOption {
  id: number;
  name: string;
}

interface SectionOption {
  id: number;
  name: string;
}

const addSchema: yup.ObjectSchema<FormValues> = yup.object({
  classId: yup
    .number()
    .required("Class is required")
    .moreThan(0, "Select a class"),
  sectionIds: yup
    .array()
    .of(yup.number().required())
    .min(1, "Select at least one section")
    .required("Section is required"),
  title: yup.string().required("Title is required"),
  videoLink: yup
    .string()
    .url("Enter a valid URL")
    .required("Video link is required"),
  description: yup.string().optional(),
  thumbnail: yup
    .mixed<FileList>()
    .required("Thumbnail is required")
    .test("file-present", "Thumbnail is required", (value) => value && value.length > 0)
    .test("file-type", "Thumbnail must be an image", (value) =>
      value && value.length > 0 ? ["image/png", "image/jpeg"].includes(value[0].type) : false
    ),
});

const editSchema: yup.ObjectSchema<FormValues> = yup.object({
  classId: yup
    .number()
    .required("Class is required")
    .moreThan(0, "Select a class"),
  sectionIds: yup
    .array()
    .of(yup.number().required())
    .min(1, "Select at least one section")
    .required("Section is required"),
  title: yup.string().required("Title is required"),
  videoLink: yup
    .string()
    .url("Enter a valid URL")
    .required("Video link is required"),
  description: yup.string().optional(),
  thumbnail: yup
    .mixed<FileList>()
    .nullable()
    .test("file-type", "Thumbnail must be an image", (value) =>
      value && value.length > 0 ? ["image/png", "image/jpeg"].includes(value[0].type) : true
    ),
});

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });

interface AddVideoTutorialFormProps {
  onSuccess?: () => void;
  video?: any;
}

const AddVideoTutorialForm = ({
  onSuccess,
  video,
}: AddVideoTutorialFormProps): React.JSX.Element => {
  const isEdit = !!video;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [classOptions, setClassOptions] = useState<ClassOption[]>([]);
  const [sectionOptions, setSectionOptions] = useState<SectionOption[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [loadingSections, setLoadingSections] = useState(false);
  const [isSectionDropdownOpen, setIsSectionDropdownOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const originalClassId = useRef<number | null>(isEdit && video ? video.class_ : null);
  const [existingThumbnail, setExistingThumbnail] = useState<string | null>(
    isEdit && video?.thumbnail_filename ? video.thumbnail_filename : null
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm<FormValues>({
    resolver: yupResolver(isEdit ? editSchema : addSchema) as any,
    defaultValues: isEdit && video
      ? {
          classId: video.class_ || 0,
          sectionIds: video.sections || [],
          title: video.title || "",
          videoLink: video.video_url || "",
          description: video.description || "",
          thumbnail: null,
        }
      : {
          classId: 0,
          sectionIds: [],
          title: "",
          videoLink: "",
          description: "",
          thumbnail: null,
        },
  });

  const selectedClassId = watch("classId");
  const thumbnail = watch("thumbnail");
  const [selectedSectionIds, setSelectedSectionIds] = useState<number[]>(isEdit && video ? video.sections || [] : []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsSectionDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Load classes
  useEffect(() => {
    const loadClasses = async () => {
      try {
        setLoadingClasses(true);
        const response = await fetchClasses();
        const classes = Array.isArray(response)
          ? response
          : response?.result || [];
        setClassOptions(
          classes.map((cls: any) => ({ id: cls.id, name: cls.name }))
        );

        if (isEdit && video) {
          setLoadingClasses(true);
          const response = await fetchClasses();
          const classes = Array.isArray(response)
            ? response
            : response?.result || [];
          setClassOptions(
            classes.map((cls: any) => ({ id: cls.id, name: cls.name }))
          );
  
          setValue("classId", video.class_ || 0);
          setLoadingClasses(false);
          return;
        }
      } catch (error) {
        toast.custom((t) => (
          <Toast
            type="error"
            message="Failed to load classes"
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      } finally {
        setLoadingClasses(false);
      }
    };
    loadClasses();
  }, [isEdit, video, setValue]);

  // Load sections when class changes
  useEffect(() => {
    const loadSectionsForClass = async () => {
      if (!selectedClassId || selectedClassId === 0) {
        setSectionOptions([]);
        setSelectedSectionIds([]);
        setValue("sectionIds", []);
        return;
      }

      try {
        setLoadingSections(true);

        const sectionIdsResponse = await fetchSectionIdsForClass(selectedClassId);
        const sectionIds = Array.isArray(sectionIdsResponse)
          ? sectionIdsResponse
          : sectionIdsResponse?.result || [];

        if (sectionIds.length === 0) {
          setSectionOptions([]);
          setSelectedSectionIds([]);
          setValue("sectionIds", []);
          return;
        }

        const sectionsResponse = await readClassSectionsByIds(sectionIds);
        const sections = Array.isArray(sectionsResponse)
          ? sectionsResponse
          : sectionsResponse?.result || [];

        setSectionOptions(
          sections.map((s: any) => ({
            id: s.section,
            name: s["section."].name,
          }))
        );

        // Reset sections if class changed
        if (isEdit && video && selectedClassId === originalClassId.current) {
          setSelectedSectionIds(video.sections || []);
          setValue("sectionIds", video.sections || []);
        } else {
          setSelectedSectionIds([]);
          setValue("sectionIds", []);
        }
      } catch (error) {
        setSectionOptions([]);
        toast.custom((t) => (
          <Toast
            type="error"
            message="Failed to load sections"
            onClose={() => toast.dismiss(t.id)}
          />
        ));
      } finally {
        setLoadingSections(false);
      }
    };

    loadSectionsForClass();
  }, [selectedClassId, isEdit, video, setValue]);

  // Sync selected sections
  useEffect(() => {
    setValue("sectionIds", selectedSectionIds);
  }, [selectedSectionIds, setValue]);

  const onSubmit: SubmitHandler<FormValues> = async (data) => {
    try {
      setIsSubmitting(true);

      let thumbnailUpload: string | undefined;
      let thumbnailFilename: string | undefined;

      // If new file uploaded
      if (data.thumbnail && data.thumbnail.length > 0) {
        thumbnailUpload = await fileToBase64(data.thumbnail[0]);
        thumbnailFilename = data.thumbnail[0].name;
      }

      // If existing thumbnail removed and no new file uploaded
      if (!existingThumbnail && (!data.thumbnail || data.thumbnail.length === 0)) {
        thumbnailUpload = "";
        thumbnailFilename = "";
      }

      if (isEdit) {
        await updateVideoTutorial(
          video.id,
          data.title,
          data.description || "",
          data.classId,
          data.sectionIds,
          data.videoLink,
          undefined,
          undefined,
          thumbnailUpload,
          thumbnailFilename
        );
      } else {
        await createVideoTutorial(
          data.title,
          data.description || "",
          data.classId,
          data.sectionIds,
          data.videoLink,
          undefined,
          undefined,
          thumbnailUpload,
          thumbnailFilename
        );
      }

      reset();
      setSectionOptions([]);
      setSelectedSectionIds([]);
      setExistingThumbnail(null);
      originalClassId.current = null;

      if (onSuccess) onSuccess();
    } catch (error: any) {
      toast.custom((t) => (
        <Toast
          type="error"
          message={error.message || (isEdit ? "Failed to update video tutorial" : "Failed to create video tutorial")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSectionToggle = (id: number) => {
    if (selectedSectionIds.includes(id)) {
      setSelectedSectionIds(selectedSectionIds.filter((sid) => sid !== id));
    } else {
      setSelectedSectionIds([...selectedSectionIds, id]);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-2">
      {/* Class + Section */}
      <div className="flex gap-2 w-full mb-3">
        {/* Class */}
        <div className="flex-1">
          <FormField label="Select Class" required>
            <select
              {...register("classId", { valueAsNumber: true })}
              className="flex h-9 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm 
              focus-visible:outline-none focus-visible:ring-1"
              disabled={loadingClasses}
            >
              <option value={0}>
                {loadingClasses ? "Loading classes..." : "Select Class"}
              </option>
              {classOptions.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>
          </FormField>
          {errors.classId && (
            <p className="text-red-500 text-xs mt-1">{errors.classId.message}</p>
          )}
        </div>

        {/* Sections */}
        <div className="flex-1 relative" ref={dropdownRef}>
          <FormField label="Select Sections" required>
            <div
              className={`flex h-9 w-full items-center rounded-md border px-2 text-sm shadow-sm 
                ${loadingSections || selectedClassId === 0 || sectionOptions.length === 0
                  ? "bg-gray-100 cursor-not-allowed border-gray-200"
                  : "bg-transparent cursor-pointer border-gray-300"
                }`}
              onClick={() => {
                if (
                  !loadingSections &&
                  selectedClassId !== 0 &&
                  sectionOptions.length > 0
                ) {
                  setIsSectionDropdownOpen(!isSectionDropdownOpen);
                }
              }}
            >
              <div className="flex flex-wrap gap-1 items-center flex-1">
                {selectedSectionIds.length > 0 ? (
                  selectedSectionIds.map((id) => {
                    const section = sectionOptions.find((s) => s.id === id);
                    return (
                      <span
                        key={id}
                        className="flex items-center bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full border border-blue-300"
                      >
                        {section?.name}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSectionToggle(id);
                          }}
                          className="ml-1 text-red-500 hover:text-red-700"
                        >
                          ✕
                        </button>
                      </span>
                    );
                  })
                ) : (
                  <span className="text-gray-400">
                    {loadingSections
                      ? "Loading sections..."
                      : selectedClassId === 0
                      ? "First select a class"
                      : sectionOptions.length === 0
                      ? "No sections available"
                      : "Select Sections"}
                  </span>
                )}
              </div>
              <svg
                className="ml-2 h-4 w-4 text-gray-400"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.08 1.04l-4.25 4.25a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </div>

            {isSectionDropdownOpen && (
              <div className="absolute z-10 mt-1 w-full rounded-md border border-gray-200 bg-white shadow-md max-h-40 overflow-auto">
                {sectionOptions.map((section) => (
                  <div
                    key={section.id}
                    className={`px-3 py-2 text-sm cursor-pointer hover:bg-gray-100 ${
                      selectedSectionIds.includes(section.id) ? "bg-blue-50" : ""
                    }`}
                    onClick={() => {
                      handleSectionToggle(section.id);
                      setIsSectionDropdownOpen(false);
                    }}
                  >
                    {section.name}
                  </div>
                ))}
              </div>
            )}
          </FormField>

          {errors.sectionIds && (
            <p className="text-red-500 text-xs mt-1">{errors.sectionIds.message}</p>
          )}
        </div>
      </div>

      {/* Title + Video Link */}
      <div className="flex gap-2 w-full mb-3">
        <div className="flex-1">
          <FormField label="Title" required>
            <Input type="text" {...register("title")} placeholder="Enter title" />
          </FormField>
          {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>}
        </div>
        <div className="flex-1">
          <FormField label="Video URL/Link" required>
            <Input type="text" {...register("videoLink")} placeholder="Paste YouTube URL" />
          </FormField>
          {errors.videoLink && <p className="text-red-500 text-xs mt-1">{errors.videoLink.message}</p>}
        </div>
      </div>

      {/* Thumbnail Upload */}
      <div className="flex gap-2 w-full mb-3">
        <div className="flex-1">
          <FormField label="Upload Thumbnail" required>
            {existingThumbnail && (!thumbnail || thumbnail.length === 0) ? (
              <div className="flex items-center justify-between border px-3 py-2 rounded-md bg-gray-50 text-sm">
                <span>{existingThumbnail}</span>
                <button
                  type="button"
                  onClick={() => {
                    setExistingThumbnail(null);
                    setValue("thumbnail", null);
                  }}
                  className="ml-2 text-red-500 hover:text-red-700"
                >
                  ✕
                </button>
              </div>
            ) : (
              <Input type="file" accept="image/*" {...register("thumbnail")} />
            )}
          </FormField>
          {errors.thumbnail && (
            <p className="text-red-500 text-xs mt-1">{errors.thumbnail.message}</p>
          )}
        </div>
      </div>

      {/* Description */}
      <div className="w-full mb-3">
        <FormField label="Description">
          <textarea
            {...register("description")}
            className="flex h-20 w-full rounded-md border border-gray-300 bg-transparent px-3 py-1 text-sm shadow-sm 
            focus-visible:outline-none focus-visible:ring-1"
            placeholder="Enter description"
            maxLength={200}
          />
        </FormField>
      </div>

      {/* Submit */}
      <div className="flex justify-end mt-4">
        <button
          type="submit"
          disabled={isSubmitting}
          className={`px-6 py-2 text-white rounded shadow transition-all ${
            isSubmitting ? "bg-[#4E99AD]/40 cursor-not-allowed" : "bg-[#4E99AD] hover:bg-[#4E99AD]/80"
          }`}
        >
          {isSubmitting ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
};

export default AddVideoTutorialForm;
