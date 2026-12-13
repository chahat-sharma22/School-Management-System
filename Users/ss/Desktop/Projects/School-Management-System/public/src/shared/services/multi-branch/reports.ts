import { trytonApiCall } from "@/lib/utils";

import { ReportType } from "@/shared/components/school-admin/multi-branch/report/index"; // wherever ReportType is defined

interface ReportParams {
  from?: string;
  to?: string;
  option?: string; // frontend dropdown like option1, option2
}

/**
 * Universal function to fetch report data via trytonApiCall
 */
export const getReportData = async (
  method: string,
  reportType: ReportType,
  params: ReportParams = {}
) => {
  let finalParams: any = [[], {}];

  switch (reportType) {
   case "dailyCollection":
  finalParams[1] = {}; // Initialize the second element as an empty object

  // Only add date_from if provided
  if (params.from) finalParams[1].date_from = params.from;

  // Only add date_to if provided
  if (params.to) finalParams[1].date_to = params.to;

  // Ensure the first and third elements exist
  if (!finalParams[0]) finalParams[0] = [];
  if (!finalParams[2]) finalParams[2] = {};
  break;


    case "userLog":
      finalParams[1] = {
        search_type: mapOptionToLabel(params.option) || "Last 7 Days",
      };
      break;

    case "income":
    case "expense":
      finalParams[1] = {
        search_type: mapOptionToLabel(params.option) || "This Month",
      };
      if (params.from) finalParams[1].date_from = params.from;
      if (params.to) finalParams[1].date_to = params.to;
      break;

    case "payroll":
      finalParams[1] = {}; // payroll expects empty object
      break;

    default:
      finalParams[1] = {};
      break;
  }

  try {
    const result = await trytonApiCall({
    //   id: new Date().getTime(),
      method,
      params: finalParams,
    });

    return result;
  } catch (error: any) {
    console.error("Error fetching report data:", error);
    throw error;
  }
};

/**
 * Map frontend dropdown options to API search_type labels
 */
const mapOptionToLabel = (option?: string) => {
  const map: Record<string, string> = {
    option1: "Today",
    option2: "This Week",
    option3: "Last Week",
    option4: "This Month",
    option5: "Last Month",
    option6: "Last 3 Month",
    option7: "Last 6 Month",
    option8: "Last 12 Month",
    option9: "This Year",
    option10: "Last Year",
    option11: "Period",
  };
  return map[option || ""] || "";
};
