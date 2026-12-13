"use client";

import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { User } from "lucide-react";
import { Input } from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { trytonApiCall } from "@/lib/utils";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import Toast from "@/components/ui/Toast";
import { listReferences, listSources } from "@/lib/api/front-office/setup-front-office";
import { fetchClassesPaginated } from "@/lib/api/academics/classes";
import { listStaffWithRole } from "@/lib/api/human-resource/staff-directory";

export default function AddAdmissionEnquiryPage() {
  const { t: t$ } = useTranslation();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    description: "",
    note: "",
    date: new Date().toISOString().split("T")[0],
    next_follow_up_date: "",
    assigned_staff: "",
    reference: "",
    source: "",
    class_enquiry: "",
    number_of_child: "",
  });
  const [sources, setSources] = useState<any[]>([]);
  const [references, setReferences] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      try {
        const sourceResp = await listSources({ offset: 0, limit: 100 });
        setSources(Array.isArray(sourceResp?.result) ? sourceResp.result : []);

        const refResp = await listReferences({ offset: 0, limit: 100 });
        setReferences(Array.isArray(refResp?.result) ? refResp.result : []);

        const classResp = await fetchClassesPaginated(1, 100);
        setClasses(Array.isArray(classResp?.data) ? classResp.data : []);

        const staffResp = await listStaffWithRole();
        let staffArr = [];
        if (Array.isArray(staffResp)) staffArr = staffResp;
        else if (staffResp && staffResp.result && Array.isArray(staffResp.result)) staffArr = staffResp.result;
        setStaff(staffArr);
      } catch (e) {
        console.error("Error fetching data:", e);
      }
    })();
  }, []);
  let missingFields = [];
  const handleSave = async () => {
    if (!formData.name.trim()) missingFields.push(t$("frontOffice.admissionEnquiry.fields.name"));
    if (!formData.phone.trim()) missingFields.push(t$("frontOffice.admissionEnquiry.fields.phone"));
    if (!formData.date) missingFields.push(t$("frontOffice.admissionEnquiry.fields.date"));
    if (!formData.next_follow_up_date) missingFields.push(t$("frontOffice.admissionEnquiry.fields.nextFollowUpDate"));
    if (!formData.source) missingFields.push(t$("frontOffice.admissionEnquiry.fields.source"));
    if (!formData.class_enquiry) missingFields.push(t$("frontOffice.admissionEnquiry.fields.class"));
    
    if (missingFields.length > 0) {
      toast.custom((tItem) => (
        <Toast
          type="error"
          message={t$("common.validationError")}
          subText={`${missingFields.join(", ")} ${missingFields.length === 1 ? t$("common.isRequired.singular") : t$("common.isRequired.plural")}`}
          onClose={() => toast.dismiss(tItem.id)}
        />
      ));
      return;
    }
    

    setLoading(true);
    try {
   
      const payload = {
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        address: formData.address,
        description: formData.description,
        note: formData.note,
        date: formData.date,
        next_follow_up_date: formData.next_follow_up_date,
        assigned_staff: formData.assigned_staff ? parseInt(formData.assigned_staff) : null,
        reference: formData.reference ? parseInt(formData.reference) : null,
        source: parseInt(formData.source),
        class_enquiry: parseInt(formData.class_enquiry),
        number_of_child: parseInt(formData.number_of_child) || 1,
        status: "active",
        active: true,
      };
     
      const body = {
        jsonrpc: "2.0",
        method: "model.school.front_office.admission_enquiry.create",
        id: 1,
        params: [[payload], {}],
      };
     
      const response = await trytonApiCall(body);
     
      toast.custom((t) => (
        <Toast
          type="info"
          message={t$("frontOffice.admissionEnquiry.messages.created")}
          onClose={() => toast.dismiss(t.id)}
        />
      ));
      router.push("/school-admin/front-office/admission-enquiry");
    } catch (e: any) {
      console.error("API Error:", JSON.stringify(e, null, 2));
      
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto rounded-lg bg-white shadow p-6 max-w-screen-2xl w-full">
      <div className="flex items-center mb-4">
        <div className="bg-blue-light text-[#4E99AD] rounded-full p-3 mr-4">
          <User size={28} />
        </div>
        <div>
          <h2 className="text-2xl font-medium font-sans leading-none tracking-wide text-gray-800">{t$("frontOffice.admissionEnquiry.add.title")}</h2>
          <div className="text-[12.5px] font-normal tracking-wide text-gray-400 mt-1.5">{t$("frontOffice.admissionEnquiry.add.subtitle")}</div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.name")} <span className="text-red-500">*</span></label>
            <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder={t$("frontOffice.admissionEnquiry.placeholders.name")} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.email")}</label>
            <Input value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder={t$("frontOffice.admissionEnquiry.placeholders.email")} />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.phone")} <span className="text-red-500">*</span></label>
            <Input value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder={t$("frontOffice.admissionEnquiry.placeholders.phone")} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.address")}</label>
            <Input value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} placeholder={t$("frontOffice.admissionEnquiry.placeholders.address")} />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.date")} <span className="text-red-500">*</span></label>
            <Input type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.nextFollowUpDate")} <span className="text-red-500">*</span></label>
            <Input type="date" value={formData.next_follow_up_date} onChange={(e) => setFormData({ ...formData, next_follow_up_date: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.description")}</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full h-20 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus-visible:outline-none focus-visible:ring-1  focus-visible:ring-[#4E99AD] text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.note")}</label>
          <textarea
            value={formData.note}
            onChange={(e) => setFormData({ ...formData, note: e.target.value })}
            className="w-full h-20 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:ring-[#4E99AD] text-sm"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.assignedStaff")}</label>
            <select
              value={formData.assigned_staff}
              onChange={(e) => setFormData({ ...formData, assigned_staff: e.target.value })}
              className="w-full h-9 rounded-md border border-gray-300 px-3 py-1 text-sm focus:outline-none focus-visible:outline-none focus-visible:ring-1  focus-visible:ring-[#4E99AD]"
            >
              <option value="">{t$("common.select")}</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {`${s.first_name} ${s.last_name || ""}`.trim()}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.reference")}</label>
            <select
              value={formData.reference}
              onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
              className="w-full h-9 rounded-md border border-gray-300 px-3 py-1 text-sm focus:outline-none focus-visible:outline-none focus-visible:ring-1  focus-visible:ring-[#4E99AD]"
            >
              <option value="">{t$("common.select")}</option>
              {references.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.source")}<span className="text-red-500">*</span></label>
            <select
              value={formData.source}
              onChange={(e) => setFormData({ ...formData, source: e.target.value })}
              className="w-full h-9 rounded-md border border-gray-300 px-3 py-1 text-sm focus:outline-none focus-visible:outline-none focus-visible:ring-1  focus-visible:ring-[#4E99AD]"
            >
              <option value="">{t$("common.select")}</option>
              {sources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.class")}<span className="text-red-500">*</span></label>
            <select
              value={formData.class_enquiry}
              onChange={(e) => setFormData({ ...formData, class_enquiry: e.target.value })}
              className="w-full h-9 rounded-md border border-gray-300 px-3 py-1 text-sm focus:outline-none focus-visible:outline-none focus-visible:ring-1  focus-visible:ring-[#4E99AD]"
            >
              <option value="">{t$("common.select")}</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t$("frontOffice.admissionEnquiry.fields.numberOfChild")}</label>
          <Input
            type="number"
            value={formData.number_of_child}
            onChange={(e) => setFormData({ ...formData, number_of_child: e.target.value })}
            placeholder={t$("frontOffice.admissionEnquiry.placeholders.numberOfChildren")}
          />
        </div>
        <div className="flex justify-end gap-3 pt-4">
          <Button text={t$("common.save")} onClick={handleSave} loading={loading} className="px-6 cursor-pointer !bg-[#4E99AD] text-white" />
          <Button
            text={t$("common.cancel")}
            variant="outlined"
            onClick={() => router.push("/school-admin/front-office/admission-enquiry")}
            disabled={loading}
            className="px-6 cursor-pointer bg-gray-300 text-gray-700"
          />
        </div>
      </div>
    </section>
  );
}