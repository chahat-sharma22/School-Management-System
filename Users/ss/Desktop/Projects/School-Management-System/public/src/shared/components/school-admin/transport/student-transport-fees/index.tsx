"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { FaTag } from "react-icons/fa6";
import { MdOutlineAssignment } from "react-icons/md";
import { Button, Card, Divider, Stack, TextField } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { debounce } from "lodash";
import type { Column } from "@/shared/core/CustomTable";
import CustomTable from "@/shared/core/CustomTable";
import CardHeader from "@/shared/core/CardHeader";
import { useResolutionHook } from "@/shared/hooks/useResolution";
import { useTranslation } from "react-i18next";
import { useUrl } from "@/shared/hooks/useUrl";
import { buildQueryParams, insertIf } from "@/shared/lib/utils/helper";
import { readStudents, type StudentData } from "@/shared/services/student";
import { readTransportFeesMasters } from "@/shared/services/transport";
import { getModuleActions } from "@/components/layout/sidebar/sidebarUtils";
import AddEditAssignVehicle from "./SelectCriteria";
import StudentFeesForm from "./StudentFeesForm";
import ExportMenu from "@/components/ui/ExportMenu";
import { getCurrentTenantId } from "@/lib/utils";

export default function TransportAssignVehicle(): ReactNode {
  const { t } = useTranslation();
  const { width } = useResolutionHook();
  const [loadingList, setLoadingList] = useState(false);
  const actions = getModuleActions("Transport", "Student Transport Fees");
  const [pagination, setPagination] = useState({ page: 1, limit: 10 });
  const [total, setTotal] = useState(0);
  const [students, setStudents] = useState<Record<string, StudentData>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const searchQueryRef = useRef("");
  searchQueryRef.current = searchQuery;
  const { params, setParams } = useUrl();
  const tableRef = useRef<HTMLDivElement>(null);
  const { data: { data: feesMasters = [] } = {}, isLoading: isLoadingFeesMasters } = useQuery({
    queryKey: ["feesMasters"],
    queryFn: () => readTransportFeesMasters({ year: 6 })
  })
  const [classSection, setClassSection] = useState<{ class: string; section: string }>({ class: "", section: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleSubmit = (): void => {
    setIsSubmitting(true);
    setSearchQuery("");
    if (classSection.class) {
      setLoadingList(true);
      readStudents(
        buildQueryParams({
          andConditions: [
            { field: "class_", operator: "=", value: classSection.class },
            ...insertIf(!!classSection.section, [{ field: "section", operator: "=", value: classSection.section }])
          ],
          orConditions: [],
          options: pagination
        })
      )
        .then(({ data: { data: studentsData = [], total } = { data: [], total: 0 } }) => {
          setStudents(
            studentsData.reduce((acc: Record<string, StudentData>, curr: StudentData) => {
              acc[curr.id as number] = curr;
              return acc;
            }, {})
          );
          setTotal(total);
        })
        .finally(() => {
          setIsSubmitting(false);
          setLoadingList(false);
        });
      setTotal(0);
    }
  };

  const handleCancel = (): void => {
    setClassSection({ class: "", section: "" });
  };

  useEffect(() => {
    const handleSearchChange = debounce(() => {
      setPagination((prev) => JSON.parse(JSON.stringify({ ...prev, page: 1 })));
    }, 500);
    handleSearchChange();
    return (): void => {
      handleSearchChange.cancel();
    };
  }, [searchQuery]);

  useEffect(() => {
    if (classSection.class) {
      setLoadingList(true);
      readStudents(
        buildQueryParams({
          andConditions: [
            { field: "class_", operator: "=", value: classSection.class },
            ...insertIf(!!classSection.section, [{ field: "section", operator: "=", value: classSection.section }])
          ],
          orConditions: searchQueryRef.current
            ? [
              { field: "first_name", operator: "ilike", value: searchQueryRef.current },
              { field: "last_name", operator: "ilike", value: searchQueryRef.current },
              { field: "roll_number", operator: "=", value: searchQueryRef.current },
              { field: "admission_no", operator: "ilike", value: searchQueryRef.current }
            ]
            : [],
          options: pagination
        })
      )
        .then(({ data: { data: studentsData = [], total } = { data: [], total: 0 } }) => {
          setStudents(
            studentsData.reduce((acc: Record<string, StudentData>, curr: StudentData) => {
              acc[curr.id as number] = curr;
              return acc;
            }, {})
          );
          setTotal(total);
        })
        .finally(() => {
          setLoadingList(false);
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination]);

  const buildExportFilters = (search = ""): any[] => {
    const filters: any[] = [];
    const tenantId = getCurrentTenantId() ?? null;
    if (tenantId) {
      filters.push(["tenant", "=", Number(tenantId)]);
    }
    if (classSection.class) {
      filters.push(["class_", "=", classSection.class]);
    }
    if (classSection.section) {
      filters.push(["section", "=", classSection.section]);
    }
    if (search) {
      filters.push([
        "OR",
        ["first_name", "ilike", `%${search}%`],
        ["last_name", "ilike", `%${search}%`],
        ["roll_number", "=", search],
        ["admission_no", "ilike", `%${search}%`]
      ]);
    }
    return filters;
  };

  const columns = [
    {
      header: t("transport.studentTransportFees.table.admissionNo"),
      minWidth: "150px",
      accessor: "admission_no"
    },
    {
      header: t("transport.studentTransportFees.table.studentName"),
      minWidth: "180px",
      accessor: "name",
      cell: (_: unknown, row: StudentData): ReactNode => {
        const firstName = row?.first_name?.trim() || row?.name?.split(" ")?.[0] || "";
        const lastName = row?.last_name?.trim();
        return lastName ? `${firstName} ${lastName}` : firstName;
      }
    },
    // {
    //   header: t("transport.studentTransportFees.table.rollNo"),
    //   minWidth: "100px",
    //   accessor: "roll_number"
    // },
    {
      header: t("transport.studentTransportFees.table.class"),
      minWidth: "120px",
      accessor: "class_section"
    },
    {
      header: t("transport.studentTransportFees.table.fatherName"),
      minWidth: "150px",
      accessor: "father_name"
    },
    {
      header: t("transport.studentTransportFees.table.dob"),
      minWidth: "120px",
      accessor: "date_of_birth",
      cell: (_: unknown, row: StudentData & { date_of_birth?: string | { year: number; month: number; day: number; __class__?: string } }): ReactNode => {
        const dob = row?.date_of_birth;
        if (!dob) return "";
        if (typeof dob === "string") {
          try {
            return new Date(dob).toLocaleDateString();
          } catch {
            return dob;
          }
        }
        if (typeof dob === "object" && "year" in dob && "month" in dob && "day" in dob) {
          return `${dob.day}/${dob.month}/${dob.year}`;
        }
        return String(dob);
      }
    },
    {
      header: t("transport.studentTransportFees.table.routeTitle"),
      minWidth: "140px",
      accessor: "route_title"
    },
    {
      header: t("transport.studentTransportFees.table.vehicleNumber"),
      minWidth: "150px",
      accessor: "vehicle_number"
    },
    {
      header: t("transport.studentTransportFees.table.pickupPoint"),
      minWidth: "140px",
      accessor: "pickup_point"
    },
    {
      header: t("transport.studentTransportFees.table.action"),
      accessor: "action",
      minWidth: "80px",
      align: "center",
      cell: (_: unknown, row: StudentData): ReactNode => (
        <>
          {actions?.includes("EDIT") && (
            <Button
              variant="text"
              title={t("transport.studentTransportFees.edit")}
              sx={{ padding: 0.4, minWidth: 0 }}
              onClick={() => setParams({ studentId: row.id?.toString() as string })}
            >
              <FaTag size={22} className={`${"text-gray-400 hover:text-lime-600"}`} />
            </Button>
          )}
        </>
      )
    }
  ] as Column[];

  return (
    <>
      {actions?.includes("VIEW") && (
        <Stack className={width > 1000 ? "mx-4 my-3" : "mx-2 my-1"} gap={3}>
          {!params.studentId ? (
            <Fragment>
              <Card className="max-w-screen-2xl w-full mx-auto">
                <Stack padding={3} gap={2}>
                  <CardHeader
                    title={t("transport.studentTransportFees.selectCriteriaTitle")}
                    startIcon={<MdOutlineAssignment size={28} className="bg-blue-100 text-[#4E99AD] "/>}
                    subTitle={t("transport.studentTransportFees.selectCriteriaSubtitle")}
                  />
                  <Divider />
                  <AddEditAssignVehicle
                    classSection={classSection}
                    setClassSection={(key: string, value: string) =>
                      setClassSection((prevState) => ({ ...prevState, [key]: value }))
                    }
                    isSubmitting={isSubmitting}
                    handleSubmit={handleSubmit}
                    handleCancel={handleCancel}
                  />
                </Stack>
              </Card>

              <Card className="max-w-screen-2xl w-full mx-auto">
                <Stack padding={3} gap={2}>
                  <CardHeader
                    title={t("transport.studentTransportFees.listTitle")}
                    startIcon={<MdOutlineAssignment size={28} className="bg-blue-100 text-[#4E99AD]"/>}
                    subTitle={t("transport.studentTransportFees.listSubtitle")}
                    action={
                      <Stack direction="row" gap={1} alignItems="center">
                        <TextField
                          sx={{ width: "200px" }}
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder={t("transport.studentTransportFees.searchPlaceholder")}
                        />
                        <ExportMenu
                          model="school.student"
                          userId={Number(localStorage.getItem("userId")) || 1}
                          fields={[
                            "admission_no",
                            "first_name",
                            "last_name",
                            "class_.name",
                            "section.name",
                            "parents.father_name",
                            "pickup_point",
                            "transport_vehicle",
                            "route_list",
                            "monthly_transport_fee"
                          ]}
                          filters={buildExportFilters(searchQuery)}
                          options={["csv", "excel", "pdf", "print"]}
                          tableRef={tableRef}
                          disabled={loadingList || total === 0}
                        />
                      </Stack>
                    }
                  />
                  <Divider />
                  <div ref={tableRef} className="table-print-container">
                    <CustomTable
                      columns={columns}
                      data={Object.values(students) as any[]}
                      loading={loadingList}
                      totalItems={total}
                      pagination={pagination}
                      onPaginationChange={setPagination}
                    />
                  </div>
                </Stack>
              </Card>
            </Fragment>
          ) : (
            <StudentFeesForm
              feesMasters={feesMasters}
              feesMasterLoading={isLoadingFeesMasters}
              initialStudentData={students[params.studentId as string]}
            />
          )}
        </Stack>
      )}
    </>
  );
}
