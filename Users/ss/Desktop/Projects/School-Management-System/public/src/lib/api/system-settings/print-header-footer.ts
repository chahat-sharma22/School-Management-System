import { trytonApiCall } from "@/lib/utils";

export async function fetchHeaderFooterDataApi() {
const tenantId = parseInt(localStorage.getItem("tenantIDs") || "0", 10);
  const body = {
    jsonrpc: "2.0",
    method: "model.print.header.footer.settings.search_read",
    params: [
        [
            ["tenant", "=", tenantId]
          ],
      0,
      null,
      null,
      [
        "id",
        "fees_receipt_header_filename",
        "fees_receipt_header_url",
        "fees_receipt_footer_content",
        "payslip_header_filename",
        "payslip_header_url",
        "payslip_footer_content",
        "general_purpose_header_filename",
        "general_purpose_header_url",
        "general_purpose_footer_content",
      ],
      {},
    ],
  };

  return trytonApiCall(body);
}

export async function createHeaderFooterDataApi(payload: any) {
  const body = {
    jsonrpc: "2.0",
    method: "model.print.header.footer.settings.create",
    params: [[payload], {}],
  };

  return trytonApiCall(body);
}


export async function updateHeaderFooterDataApi(recordId: number, payload: any) {
  const body = {
    jsonrpc: "2.0",
    method: "model.print.header.footer.settings.write",
    params: [[recordId], payload, {}],
  };

  return trytonApiCall(body);
}
