import React from "react";
import { PiStudentFill } from "react-icons/pi";
import Flex from "@/components/ui/Flex";
import { FormField } from "@/components/forms/FormField";
import Button from "@/components/ui/Button";
import FormInput from "@/shared/core/FormInput";
import { useTranslation } from "react-i18next";

interface Filter {
  type: "text" | "select" | "date";
  label: string;
  name: string;
  placeholder: string;
  options?: { label: string; value: string | number }[];
  onChange: (value: string) => void;
  isRequired?: boolean;
}

interface FilterAndSearchProps {
  report: string;
  classOptions?: { label: string; value: number }[];
  sectionOptions?: { label: string; value: number }[];
  categoryOptions?: { label: string; value: number}[];
  onClassChange?: (value: number) => void;
  onSectionChange?: (value: number) => void;
  onFilterChange?: (filters: Record<string, any>) => void;
  onSearch?: () => void;
}

const FilterAndSearch: React.FC<FilterAndSearchProps> = ({ report, classOptions, sectionOptions, categoryOptions, onClassChange, onSectionChange, onFilterChange, onSearch }) => {
  const { t } = useTranslation();
  const [searchParameters, setSearchParameters] = React.useState<Record<string, any>>({});
  const [classSectionIds, setClassSectionIds] = React.useState<{label: string, value: number}[]>([]);
  const [errors, setErrors] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    if (sectionOptions) setClassSectionIds(sectionOptions);
  }, [sectionOptions]);

  const admissionYearOptions = (): {label: string, value: number} [] => {
    const currentYear = new Date().getFullYear();
    const years = []

    for(let year=0; year<5; year++) {
      years.push({
        label: `${currentYear - year}`,
        value: currentYear - year
      })
    }
    return years;
  }

  const filterData = React.useMemo(() => [
    {
      report: "Student Report",
      title: t("reports.studentInformation.filters.titles.searchStudents"),
      description: t("reports.studentInformation.filters.descriptions.searchStudents"),
      filters: [
        {
          label: t("reports.studentInformation.filters.labels.class"),
          type: "select",
          name: "selectClass",
          placeholder: t("reports.studentInformation.filters.placeholders.selectClass"),
          options: classOptions,
          onChange: () => {},
          isRequired: true
        },
        {
          label: t("reports.studentInformation.filters.labels.section"),
          type: "select",
          name: "selectSection",
          placeholder: t("reports.studentInformation.filters.placeholders.selectSection"),
          options: classSectionIds,
          onChange: () => {},
          isRequired: false
        },
        {
          label: t("reports.studentInformation.filters.labels.category"),
          type: "select",
          name: "selectCategory",
          placeholder: t("reports.studentInformation.filters.placeholders.selectCategory"),
          options: categoryOptions,
          onChange: () => {},
          isRequired: false
        },
        {
          label: t("reports.studentInformation.filters.labels.gender"),
          type: "select",
          name: "selectGender",
          placeholder: t("reports.studentInformation.filters.placeholders.selectGender"),
          options: [
            { label: t("reports.studentInformation.filters.options.male"), value: "male" },
            { label: t("reports.studentInformation.filters.options.female"), value: "female" },
            { label: t("reports.studentInformation.filters.options.other"), value: "other" }
          ],
          onChange: () => {},
          isRequired: false
        },
        {
          label: t("reports.studentInformation.filters.labels.rte"),
          type: "select",
          name: "selectRTE",
          placeholder: t("reports.studentInformation.filters.placeholders.selectRTE"),
          options: [
            { label: t("reports.studentInformation.filters.options.yes"), value: "yes" },
            { label: t("reports.studentInformation.filters.options.no"), value: "no" }
          ],
          onChange: () => {},
          isRequired: false
        }
      ]
    },
    {
      report: "Guardian Report",
      title: t("reports.studentInformation.filters.titles.searchGuardians"),
      description: t("reports.studentInformation.filters.descriptions.searchGuardians"),
      filters: [
        {
          label: t("reports.studentInformation.filters.labels.class"),
          type: "select",
          name: "selectClass",
          placeholder: t("reports.studentInformation.filters.placeholders.selectClass"),
          options: classOptions,
          onChange: () => {},
          isRequired: true
        },
        {
          label: t("reports.studentInformation.filters.labels.section"),
          type: "select",
          name: "selectSection",
          placeholder: t("reports.studentInformation.filters.placeholders.selectSection"),
          options: classSectionIds,
          onChange: () => {},
          isRequired: true
        }
      ]
    },
    {
      report: "Student History",
      title: t("reports.studentInformation.filters.titles.searchStudentHistory"),
      description: t("reports.studentInformation.filters.descriptions.searchStudentHistory"),
      filters: [
        {
          label: t("reports.studentInformation.filters.labels.class"),
          type: "select",
          name: "selectClass",
          placeholder: t("reports.studentInformation.filters.placeholders.selectClass"),
          options: classOptions,
          onChange: () => {},
          isRequired: true
        },
        {
          label: t("reports.studentInformation.filters.labels.admissionYear"),
          type: "select",
          name: "selectAdmissionYear",
          placeholder: t("reports.studentInformation.filters.placeholders.selectAdmissionYear"),
          options: admissionYearOptions(),
          onChange: () => {}
        }
      ]
    },
    {
      report: "Class Subject Report",
      title: t("reports.studentInformation.filters.titles.searchClassSubjectReport"),
      description: t("reports.studentInformation.filters.descriptions.searchClassSubjectReport"),
      filters: [
        {
          label: t("reports.studentInformation.filters.labels.class"),
          type: "select",
          name: "selectClass",
          placeholder: t("reports.studentInformation.filters.placeholders.selectClass"),
          options: classOptions,
          onChange: () => {},
          isRequired: true
        },
        {
          label: t("reports.studentInformation.filters.labels.section"),
          type: "select",
          name: "selectSection",
          placeholder: t("reports.studentInformation.filters.placeholders.selectSection"),
          options: classSectionIds,
          onChange: () => {},
          isRequired: true
        }
      ]
    },
    {
      report: "Admission Report",
      title: t("reports.studentInformation.filters.titles.searchAdmissionReport"),
      description: t("reports.studentInformation.filters.descriptions.searchAdmissionReport"),
      filters: [
        {
          label: t("reports.studentInformation.filters.labels.searchType"),
          type: "select",
          name: "selectType",
          placeholder: t("reports.studentInformation.filters.placeholders.selectType"),
          options: [
            { label: t("reports.studentInformation.filters.options.today"), value: "today" },
            { label: t("reports.studentInformation.filters.options.thisWeek"), value: "this_week" },
            { label: t("reports.studentInformation.filters.options.lastWeek"), value: "last_week" },
            { label: t("reports.studentInformation.filters.options.thisMonth"), value: "this_month" },
            { label: t("reports.studentInformation.filters.options.lastMonth"), value: "last_month" },
            { label: t("reports.studentInformation.filters.options.last3Months"), value: "last_3_months" },
            { label: t("reports.studentInformation.filters.options.last6Months"), value: "last_6_months" },
            { label: t("reports.studentInformation.filters.options.last12Months"), value: "last_12_months" },
            { label: t("reports.studentInformation.filters.options.thisYear"), value: "this_year" },
            { label: t("reports.studentInformation.filters.options.lastYear"), value: "last_year" },
            { label: t("reports.studentInformation.filters.options.period"), value: "period" }
          ],
          onChange: () => {},
          isRequired: true
        },
        {
          label: t("reports.studentInformation.filters.labels.fromDate"),
          type: "date",
          name: "fromDate",
          placeholder: t("reports.studentInformation.filters.placeholders.fromDate"),
          options: [],
          onChange: () => {}
        },
        {
          label: t("reports.studentInformation.filters.labels.toDate"),
          type: "date",
          name: "toDate",
          placeholder: t("reports.studentInformation.filters.placeholders.toDate"),
          options: [],
          onChange: () => {}
        }
      ]
    },
    {
      report: "Sibling Report",
      title: t("reports.studentInformation.filters.titles.searchSiblingReport"),
      description: t("reports.studentInformation.filters.descriptions.searchSiblingReport"),
      filters: [
        {
          label: t("reports.studentInformation.filters.labels.class"),
          type: "select",
          name: "selectClass",
          placeholder: t("reports.studentInformation.filters.placeholders.selectClass"),
          options: classOptions,
          onChange: () => {},
          isRequired: true
        },
        {
          label: t("reports.studentInformation.filters.labels.section"),
          type: "select",
          name: "selectSection",
          placeholder: t("reports.studentInformation.filters.placeholders.selectSection"),
          options: classSectionIds,
          onChange: () => {},
          isRequired: true
        }
      ]
    },
    {
      report: "Student Profile",
      title: t("reports.studentInformation.filters.titles.searchStudentProfile"),
      description: t("reports.studentInformation.filters.descriptions.searchStudentProfile"),
      filters: [
        {
          label: t("reports.studentInformation.filters.labels.admissionDate"),
          type: "select",
          name: "admissionDate",
          placeholder: t("reports.studentInformation.filters.placeholders.selectAdmissionDate"),
          options: [
            { label: t("reports.studentInformation.filters.options.today"), value: "today" },
            { label: t("reports.studentInformation.filters.options.thisWeek"), value: "this_week" },
            { label: t("reports.studentInformation.filters.options.lastWeek"), value: "last_week" },
            { label: t("reports.studentInformation.filters.options.thisMonth"), value: "this_month" },
            { label: t("reports.studentInformation.filters.options.lastMonth"), value: "last_month" },
            { label: t("reports.studentInformation.filters.options.last3Months"), value: "last_3_months" },
            { label: t("reports.studentInformation.filters.options.last6Months"), value: "last_6_months" },
            { label: t("reports.studentInformation.filters.options.last12Months"), value: "last_12_months" },
            { label: t("reports.studentInformation.filters.options.thisYear"), value: "this_year" },
            { label: t("reports.studentInformation.filters.options.lastYear"), value: "last_year" },
            { label: t("reports.studentInformation.filters.options.period"), value: "period" }
          ],
          onChange: () => {}
        },
        {
          label: t("reports.studentInformation.filters.labels.fromDate"),
          type: "date",
          name: "fromDate",
          placeholder: t("reports.studentInformation.filters.placeholders.fromDate"),
          options: [],
          onChange: () => {}
        },
        {
          label: t("reports.studentInformation.filters.labels.toDate"),
          type: "date",
          name: "toDate",
          placeholder: t("reports.studentInformation.filters.placeholders.toDate"),
          options: [],
          onChange: () => {}
        },
        {
          label: t("reports.studentInformation.filters.labels.class"),
          type: "select",
          name: "selectClass",
          placeholder: t("reports.studentInformation.filters.placeholders.selectClass"),
          options: classOptions,
          onChange: () => {},
          isRequired: true
        },
        {
          label: t("reports.studentInformation.filters.labels.section"),
          type: "select",
          name: "selectSection",
          placeholder: t("reports.studentInformation.filters.placeholders.selectSection"),
          options: classSectionIds,
          onChange: () => {},
          isRequired: true
        }
      ]
    },
  ] as {
    report: string;
    title: string;
    description: string;
    filters: Filter[];
  }[], [t, classOptions, classSectionIds, categoryOptions, admissionYearOptions]);
  const activeReport = filterData.find((f) => f.report === report);

    const onchangeHandler = (value: string | number, filter: Filter) => {
      let formattedValue = value;

      if (filter.type === "date" && value) {
        const date = new Date(value);
        formattedValue = date.toISOString().split("T")[0];
      }

      setSearchParameters((prev) => {
        const updatedFilters = { ...prev, [filter.name]: formattedValue };

        if (onFilterChange) onFilterChange(updatedFilters);

        return updatedFilters;
      });

      if (filter.name === "selectClass" && onClassChange) {
        onClassChange(Number(value));
      }
      if (filter.name === "selectSection" && onSectionChange) {
        onSectionChange(Number(value));
      }
    };

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-0 max-w-screen-2xl w-full">
      <div className="flex items-center p-4 pb-0">
        <div className="bg-[#4E99AD]/10 text-[#4E99AD] rounded-full p-3 mr-4">
          <PiStudentFill size={28} />
        </div>
        <div>
          <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">
            {activeReport?.title || t("reports.studentInformation.filters.titles.searchCriteria")}
          </h2>
          <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">
            {activeReport?.description || t("reports.studentInformation.filters.descriptions.setSearchCriteria")}
          </div>
        </div>
      </div>

      <form className="max-w-screen-2xl w-full p-4 flex flex-col gap-2 items-center">
        <Flex gap={4} className="w-full items-end flex-wrap">
          {activeReport?.filters.map((filter, index) => {
            // Hide From/To Date if admissionDate or selectType is not "period"
            if (
              (filter.name === "fromDate" || filter.name === "toDate") &&
              searchParameters?.[ (report === "Student Profile") ? "admissionDate" : "selectType" ] !== "period"
            ) {
              return null;
            }

            return (
              <FormField key={index} label={filter.label} required={filter.isRequired} className="flex-1 max-w-[350px]">
                <FormInput
                  type={filter.type}
                  name={filter.name}
                  placeholder={filter.placeholder}
                  options={filter.options}
                  onChange={(value: any) => onchangeHandler(value, filter)}
                />
                {errors[filter.name] && (
                  <div className="text-red-500 text-xs mt-1">{errors[filter.name]}</div>
                )}
              </FormField>
            );
          })}
        </Flex>

        <Flex gap={4} className="w-full justify-end mt-4">
          <Button
            type="button"
            text={t("reports.studentInformation.filters.button.search")}
            onClick={() => {
              const newErrors: Record<string, string> = {};

              // Validate required fields
              activeReport?.filters.forEach((filter) => {
                if (filter.isRequired && !searchParameters[filter.name]) {
                  newErrors[filter.name] = `${filter.label} ${t("reports.studentInformation.filters.errors.isRequired")}`;
                }
              });

              setErrors(newErrors);

              // Stop search if errors exist
              if (Object.keys(newErrors).length > 0) {
                console.warn("Validation failed:", newErrors);
                return;
              }

              if (typeof onFilterChange === "function") onFilterChange(searchParameters);
              if (typeof onSearch === "function") onSearch();
            }}
          />
        </Flex>
      </form>
    </section>
  );
};

export default FilterAndSearch;
