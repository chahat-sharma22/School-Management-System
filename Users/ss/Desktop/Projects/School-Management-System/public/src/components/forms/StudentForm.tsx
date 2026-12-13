import React, { useState, useEffect } from "react";
import FormInput from "@/shared/core/FormInput";
import Button from "../ui/Button";
import { Input } from "../ui/Input";
import { fetchClasses } from "@/lib/api/academics/classes";
import { fetchSections } from "@/lib/api/academics/sections";
import { listStudentHouses } from "@/lib/api/student-info/student-house";
import { listStudentCategories } from "@/lib/api/student-info/student-category";
import { searchFeesMasters } from "@/lib/api/fees-master";
import { searchFeesDiscounts } from "@/lib/api/fees-discount";
import { listFeesGroups, getFeesMaster } from "@/lib/api/fees-group";
import { listFeesTypes } from "@/lib/api/fees-type";
import { FiEye, FiX } from "react-icons/fi";
import { fetchStudentsByClassAndSection } from "@/lib/api/student-info/student-details";
import { routeList } from "@/lib/api/transport/route";
import { pickupPointList } from "@/lib/api/transport/pickup-point";
import { hostelList } from "@/lib/api/hostel/hostel";
import { roomList } from "@/lib/api/hostel/room";
import Modal from "@/shared/core/Modal";
import Card from "../ui/Card";
import ConfirmModal from "../ui/ConfirmModal";
import { Stack, Tooltip } from "@mui/material";
import { useCurrencyStore } from "@/lib/store/currencyStore";
import { useTranslation } from "react-i18next";
import { useRouter } from 'next/navigation';

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function camelToSnake(str: string): string {
  return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
}

function mapKeysToSnakeCase(obj: any): any {
  if (Array.isArray(obj)) {
    return obj.map(mapKeysToSnakeCase);
  } else if (obj && typeof obj === 'object' && obj.constructor === Object) {
    const newObj: any = {};
    Object.keys(obj).forEach(key => {
      newObj[camelToSnake(key)] = mapKeysToSnakeCase(obj[key]);
    });
    return newObj;
  }
  return obj;
}

function getChangedFields(initial: any, current: any) {
  const changed: any = {};
  for (const key in current) {
    if (typeof current[key] === 'object' && current[key] !== null) {
      if (JSON.stringify(current[key]) !== JSON.stringify(initial[key])) {
        changed[key] = current[key];
      }
    } else if (current[key] !== initial[key]) {
      changed[key] = current[key];
    }
  }
  return changed;
}

function normalizePhotoForApi(photo: any) {
  if (!photo) return null;
  if (typeof photo === 'string' && photo.startsWith('data:')) {
    return photo.split(',').pop() || '';
  }
  return null;
}

function normalizeDocumentForApi(document: any) {
  if (!document) return null;
  if (typeof document === 'string' && document.startsWith('data:')) {
    return document.split(',').pop() || '';
  }
  return null;
}

// Helper function to convert empty strings to null (for create mode only)
function convertEmptyStringsToNull(obj: any): any {
  if (obj === null || obj === undefined) {
    return obj;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(convertEmptyStringsToNull);
  }
  
  if (typeof obj === 'object' && obj.constructor === Object) {
    const newObj: any = {};
    Object.keys(obj).forEach(key => {
      const value = obj[key];
      if (typeof value === 'string' && value.trim() === '') {
        newObj[key] = null;
      } else if (typeof value === 'object') {
        newObj[key] = convertEmptyStringsToNull(value);
      } else {
        newObj[key] = value;
      }
    });
    return newObj;
  }
  
  return obj;
}

const today = new Date().toISOString().split("T")[0];

const defaultFormState = {
  admissionNo: "",
  rollNumber: "",
  selectedClass: null as number | null,
  selectedSection: null as number | null,
  firstName: "",
  lastName: "",
  gender: "",
  dateOfBirth: "",
  selectedCategory: null as number | null,
  religion: "",
  caste: "",
  mobileNumber: "",
  email: "",
  admission_date: today,
  studentPhotoFilename: "",
  studentPhoto: null as string | null,
  bloodGroup: "",
  selectedHouse: null as number | null,
  height: null as number | null,
  weight: null as number | null,
  measurementDate: today,
  routeList: null as number | null,
  pickupPoint: null as number | null,
  feesMonth: "",
  hostel: null as number | null,
  room: null as number | null,
  fatherName: "",
  fatherPhone: "",
  fatherOccupation: "",
  fatherPhotoFilename: "",
  fatherPhoto: null as string | null,
  motherName: "",
  motherPhone: "",
  motherOccupation: "",
  motherPhotoFilename: "",
  motherPhoto: null as string | null,
  guardianIs: "",
  guardianName: "",
  guardianRelation: "",
  guardianEmail: "",
  guardianPhone: "",
  guardianOccupation: "",
  guardianAddress: "",
  guardianPhotoFilename: "",
  guardianPhoto: null as string | null,
  currentAddress: "",
  permanentAddress: "",
  guardianAddressIsCurrent: "",
  permanentAddressIsCurrent: "",
  bankAccountNumber: "",
  bankName: "",
  ifscCode: "",
  nationalIdNumber: "",
  localIdNumber: "",
  rte: false,
  previousSchoolDetails: "",
  note: "",
  medical_history: "",
  status: "",
  selectedFees: [] as number[],
  selectedDiscounts: [] as number[],
};

interface Document {
  id?: number;
  title: string;
  document: string;
  document_filename: string;
  document_url: string
}

interface StudentFormProps {
  mode: "add" | "edit";
  initialValues?: Partial<typeof defaultFormState> & { 
    documents?: Document[]; 
    siblings?: any[];
    feesDetailIds?: { fee_master: number; id: number }[];
    feesDiscountDetailIds?: { fees_discount: number; id: number }[];
  };
  onSubmit: (data: any) => Promise<void>;
  loading?: boolean;
}

const StudentForm: React.FC<StudentFormProps> = ({ mode, initialValues, onSubmit, loading }) => {
  const { t } = useTranslation();
  const [form, setForm] = useState({ ...defaultFormState, ...(initialValues || {}) });
  const [classList, setClassList] = useState<any[]>([]);
  const [sectionList, setSectionList] = useState<any[]>([]);
  const [houseList, setHouseList] = useState<any[]>([]);
  const [categoryList, setCategoryList] = useState<any[]>([]);
  const [feesList, setFeesList] = useState<any[]>([]);
  const [discountsList, setDiscountsList] = useState<any[]>([]);
  const [feesGroups, setFeesGroups] = useState<any[]>([]);
  const [feesTypes, setFeesTypes] = useState<any[]>([]);
  const [documents, setDocuments] = useState<Document[]>(
    mode === "edit" && initialValues?.documents
      ? initialValues.documents.map(doc => ({
          id: doc.id,
          title: doc.title || "",
          document: doc.document || "",
          document_filename: doc.document_filename || "",
          document_url: doc.document_url || ""
        }))
      : [{ title: "", document: "", document_filename: "", document_url: "" }]
  );
  const [removeDocumentIds, setRemoveDocumentIds] = useState<number[]>([]);
  const [siblings, setSiblings] = useState([
    { sibling_name: "", sibling_class: "", sibling_section: "", sibling_relation: "" }
  ]);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [documentsChanged, setDocumentsChanged] = useState(false);
  const [siblingsChanged, setSiblingsChanged] = useState(false);
  const [photoChanged, setPhotoChanged] = useState({
    studentPhoto: false,
    fatherPhoto: false,
    motherPhoto: false,
    guardianPhoto: false,
  });
  const [siblingModalOpen, setSiblingModalOpen] = useState(false);
  const [selectedSibling, setSelectedSibling] = useState<any>(null);
  const [siblingClass, setSiblingClass] = useState("");
  const [siblingSection, setSiblingSection] = useState("");
  const [siblingStudent, setSiblingStudent] = useState("");
  const [siblingList, setSiblingList] = useState<any[]>([]);
  const [siblingStudents, setSiblingStudents] = useState<any[]>([]);
  const [selectedSiblingIds, setSelectedSiblingIds] = useState<number[]>([]);
  const [removeSiblingId, setRemoveSiblingID] = useState<number[]>([]);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [routeListState, setRouteListState] = useState<any[]>([]);
  const [pickupPointState, setPickupPointState] = useState<any[]>([]);
  const [hostelListState, setHostelListState] = useState<any[]>([]);
  const [roomListState, setRoomListState] = useState<any[]>([]);
  const [expandedGroups, setExpandedGroups] = useState<Set<number>>(new Set());
  const [groupDetails, setGroupDetails] = useState<Record<number, any[]>>({});
  const [feesDetailIds, setFeesDetailIds] = useState<{ fee_master: number; id: number }[]>(
    initialValues?.feesDetailIds || []
  );
  const [feesDiscountDetailIds, setFeesDiscountDetailIds] = useState<{ fees_discount: number; id: number }[]>(
    initialValues?.feesDiscountDetailIds || []
  );
  const currencySymbol = useCurrencyStore((s) => s.currencySymbol) || "$";
  const router = useRouter();

  // Helper function to normalize initial values for photos and documents
  const normalizeInitialValues = (initial: any) => {
    const normalized: any = { ...initial };
    
    // Normalize student photo
    if (initial.student_photo_filename) {
      normalized.studentPhotoFilename = initial.student_photo_filename;
    }
    if (initial.student_photo) {
      normalized.studentPhoto = `data:image/jpeg;base64,${initial.student_photo}`;
    }
    
    // Normalize medical field (API returns 'medical', form uses 'medical_history')
    if (initial.medical_history !== undefined) {
      normalized.medical_history = initial.medical_history;
    }
    
    // Normalize parent photos
    if (initial.parents && Array.isArray(initial.parents) && initial.parents.length > 0) {
      const parentData = initial.parents[0];
      if (parentData.father_photo_filename) {
        normalized.fatherPhotoFilename = parentData.father_photo_filename;
      }
      if (parentData.father_photo) {
        normalized.fatherPhoto = `data:image/jpeg;base64,${parentData.father_photo}`;
      }
      if (parentData.mother_photo_filename) {
        normalized.motherPhotoFilename = parentData.mother_photo_filename;
      }
      if (parentData.mother_photo) {
        normalized.motherPhoto = `data:image/jpeg;base64,${parentData.mother_photo}`;
      }
      if (parentData.guardian_photo_filename) {
        normalized.guardianPhotoFilename = parentData.guardian_photo_filename;
      }
      if (parentData.guardian_photo) {
        normalized.guardianPhoto = `data:image/jpeg;base64,${parentData.guardian_photo}`;
      }
    }
    
    return normalized;
  };


  // ----  First render getting all the data needed for dropdowns
  useEffect(() => {
    fetchClasses().then((res: any) => {
      const arr: any[] = Array.isArray(res)
        ? res
        : res && Array.isArray((res as Record<string, unknown>)?.result)
        ? ((res as Record<string, unknown>)?.result as any[])
        : [];
      setClassList(
        Array.isArray(arr)
          ? arr.map((c: any) => ({
              id: Number(c.id),
              name: String(c.name),
              sections: Array.isArray(c.sections) ? c.sections.map(Number) : []
            }))
          : []
      );
    });
    fetchSections().then((secRes: unknown) => {
      let secData: any[] = [];
      if (secRes && typeof secRes === "object" && "sections" in secRes) {
        secData = (secRes as { sections: any[] }).sections || [];
      } else if (secRes && typeof secRes === "object" && "result" in secRes) {
        const result = (secRes as { result: unknown }).result;
        secData = Array.isArray(result) ? result : [];
      } else if (Array.isArray(secRes)) {
        secData = secRes as any[];
      }
      setSectionList(
        secData.map((s) => ({ id: Number(s.id), name: String(s.name) }))
      );
    });
    listStudentHouses().then((res: unknown) => {
      const houses = Array.isArray(res)
        ? res
        : res && Array.isArray((res as Record<string, unknown>)?.result)
        ? (res as Record<string, unknown>)?.result
        : [];
      setHouseList(houses as { id: number; name: string; description?: string }[]);
    });
    listStudentCategories().then((res: unknown) => {
      const categories = Array.isArray(res)
        ? res
        : res && Array.isArray((res as Record<string, unknown>)?.result)
        ? (res as Record<string, unknown>)?.result
        : [];
      setCategoryList(categories as { id: number; name: string; description?: string }[]);
    });
    searchFeesMasters().then((res: any) => {
      const arr = Array.isArray(res) ? res : res?.result || [];
      setFeesList(arr);
    });
    searchFeesDiscounts().then((res: any) => {
      const arr = Array.isArray(res) ? res : res?.result || [];
      setDiscountsList(arr);
    });
    listFeesGroups().then((res: any) => {
      const arr = Array.isArray(res) ? res : res?.result || [];
      setFeesGroups(arr);
    });
    listFeesTypes().then((res: any) => {
      const arr = Array.isArray(res) ? res : res?.result || [];
      setFeesTypes(arr);
    });
    routeList().then((res: any) => {
      const arr = Array.isArray(res?.result) ? res.result : [];
      setRouteListState(arr);
    });
    hostelList().then((res: any) => {
      const arr = Array.isArray(res?.result) ? res.result : [];
      setHostelListState(arr);
    });
  }, []);

  // ----- Fetch pickup points filtered by selected route
  useEffect(() => {
    if (form.routeList) {
      const domain = [["route_pickup_points.route", "=", form.routeList]];
      pickupPointList(domain).then((res: any) => {
        const arr = Array.isArray(res?.result) ? res.result : [];
        setPickupPointState(arr);
      });
    } else {
      // Clear pickup points when no route is selected
      setPickupPointState([]);
    }
  }, [form.routeList]);

  // ------ Fetch rooms filtered by selected hostel
  useEffect(() => {
    if (form.hostel) {
      const domain = [["hostel", "=", form.hostel]];
      roomList(domain).then((res: any) => {
        const arr = Array.isArray(res?.result) ? res.result : [];
        setRoomListState(arr);
      });
    } else {
      // Clear rooms when no hostel is selected
      setRoomListState([]);
    }
  }, [form.hostel]);

  // ------ Fetch siblings filtered by selected class and section
  useEffect(() => {
    if (siblingClass && siblingSection) {
      fetchStudentsByClassAndSection(Number(siblingClass), Number(siblingSection)).then((res: any) => {
        const arr = Array.isArray(res) ? res : res?.result || [];
        setSiblingStudents(arr);
      });
    } else {
      setSiblingStudents([]);
    }
  }, [siblingClass, siblingSection]);

  useEffect(() => {
    if (mode === "edit" && initialValues) {
      const sibs = Array.isArray((initialValues as any).siblings)
        ? (initialValues as any).siblings
        : [];
      setSelectedSiblingIds(
        sibs.map((s: any) => typeof s === "object" ? s.id : s)
      );
      setSiblingList(sibs);
    }
  }, [mode, initialValues]);

  // Updated useEffect to properly set normalized initial values
  useEffect(() => {
    if (initialValues) {
      console.log(`this is ${mode} and thiss is initial values ${initialValues}`)
      const normalizedInitial = normalizeInitialValues(initialValues);
      setForm((prev) => ({ ...defaultFormState, ...normalizedInitial }));
      
      // Set the ID mappings for remove operations
      if (initialValues.feesDetailIds) {
        setFeesDetailIds(initialValues.feesDetailIds);
      }
      if (initialValues.feesDiscountDetailIds) {
        setFeesDiscountDetailIds(initialValues.feesDiscountDetailIds);
      }
    }
  }, [initialValues]);

const classSectionIds = form.selectedClass
    ? Array.isArray(classList.find((c) => c.id === form.selectedClass)?.sections)
      ? (classList.find((c) => c.id === form.selectedClass)?.sections as any[]).map(Number)
      : []
    : [];
  const filteredSections = sectionList.filter((s) =>
    classSectionIds.includes(Number(s.id))
  );

  // Filtered sections for sibling modal based on selected sibling class
  const siblingSectionIds = siblingClass
    ? Array.isArray(classList.find((c) => c.id === Number(siblingClass))?.sections)
      ? (classList.find((c) => c.id === Number(siblingClass))?.sections as any[]).map(Number)
      : []
    : [];
  const filteredSiblingSections = sectionList.filter((s) =>
    siblingSectionIds.includes(Number(s.id))
  );

  // Group fees by fee group for display
  const groupedFees = feesList.reduce((acc: any, fee: any) => {
    const groupId = fee.fees_group;
    const group = feesGroups.find(g => g.id === groupId);
    if (!group) return acc;
    if (!acc[groupId]) {
      acc[groupId] = {
        groupId,
        groupName: group.name,
        types: [],
        totalAmount: 0,
        feeIds: []
      };
    }
    acc[groupId].types.push(feesTypes.find(t => t.id === fee.fees_type)?.name || fee.fees_type);
    acc[groupId].totalAmount += Number(fee.amount?.decimal || fee.amount || 0);
    acc[groupId].feeIds.push(fee.id);
    return acc;
  }, {});

  const handleDocumentChange = (idx: number, field: string, value: string) => {
    setDocumentsChanged(true);
    setDocuments(docs => docs.map((doc, i) => i === idx ? { ...doc, [field]: value } : doc));
  };

  const handleDocumentFile = async (idx: number, file: File) => {
    setDocumentsChanged(true);
    const base64 = await fileToBase64(file);
    setDocuments(docs => docs.map((doc, i) => i === idx ? { ...doc, document: base64, document_filename: file.name } : doc));
  };

  const addDocumentRow = () => {
    setDocumentsChanged(true);
    setDocuments(docs => [...docs, { title: "", document: "", document_filename: "", document_url: "" }]);
  };

  const removeDocumentRow = (idx: number) => {
    setDocumentsChanged(true);
    const document = documents[idx];
    if (document.id) {
      setRemoveDocumentIds(prev => {
        if (!prev.includes(document.id!)) {
          return [...prev, document.id!];
        }
        return prev;
      });
    }
    setDocuments(prevDocs => prevDocs.filter((_, i) => i !== idx));
  };

  const handleSiblingChange = (idx: number, field: string, value: string) => {
    setSiblingsChanged(true);
    setSiblings(sibs => sibs.map((sib, i) => {
      if (i !== idx) return sib;
      if (field === "sibling_class") {
        return { ...sib, sibling_class: value, sibling_section: "" };
      }
      return { ...sib, [field]: value };
    }));
  };

  const addSiblingRow = () => {
    setSiblingsChanged(true);
    setSiblings(sibs => [...sibs, { sibling_name: "", sibling_class: "", sibling_section: "", sibling_relation: "" }]);
  };

  const removeSiblingRow = (idx: number) => {
    setSiblingsChanged(true);
    setSiblings(sibs => sibs.filter((_, i) => i !== idx));
  };

  const handlePhotoChange = (key: string, file: File) => {
    setPhotoChanged((prev) => ({ ...prev, [key]: true }));
    fileToBase64(file).then((base64) => {
      setForm((prev: any) => ({
        ...prev,
        [key]: base64,
        [`${key}Filename`]: file.name,
      }));
    });
  };

  const toggleGroup = async (groupId: number) => {
    const isExpanded = expandedGroups.has(groupId);
    const newExpanded = new Set(expandedGroups);
    if (isExpanded) {
      newExpanded.delete(groupId);
    } else {
      newExpanded.add(groupId);
      if (!groupDetails[groupId]) {
        const res = await getFeesMaster(groupId);
        const details = Array.isArray(res) ? res : res?.result || [];
        setGroupDetails(prev => ({ ...prev, [groupId]: details }));
      }
    }
    setExpandedGroups(newExpanded);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (mode === "edit") {
      setSaveModalOpen(true);
    } else {
      await submitForm();
    }
  };

  const submitForm = async () => {
    let guardianName = form.guardianName;
    let guardianRelation = form.guardianRelation;
    let guardianEmail = form.guardianEmail;
    let guardianPhone = form.guardianPhone;
    let guardianOccupation = form.guardianOccupation;
    let guardianAddress = form.guardianAddress;
    let guardianPhotoFilename = form.guardianPhotoFilename;
    let guardianPhoto = form.guardianPhoto;
  
    if (form.guardianIs === "father") {
      guardianName = form.fatherName;
      guardianRelation = "Father";
      guardianEmail = form.guardianEmail || "";
      guardianPhone = form.fatherPhone;
      guardianOccupation = form.fatherOccupation;
      guardianAddress = form.guardianAddress;
      guardianPhotoFilename = form.fatherPhotoFilename;
      guardianPhoto = form.fatherPhoto;
    } else if (form.guardianIs === "mother") {
      guardianName = form.motherName;
      guardianRelation = "Mother";
      guardianEmail = form.guardianEmail || "";
      guardianPhone = form.motherPhone;
      guardianOccupation = form.motherOccupation;
      guardianAddress = form.guardianAddress;
      guardianPhotoFilename = form.motherPhotoFilename;
      guardianPhoto = form.motherPhoto;
    }
  
    const { selectedFees, selectedDiscounts, selectedCategory, selectedClass, selectedSection, selectedHouse, routeList, pickupPoint, ...restForm } = form;
    let status = (restForm.status || '').toLowerCase();
    const allowedStatus = ['active', 'inactive', 'transferred', 'left', 'suspended'];
    if (!allowedStatus.includes(status)) {
      status = 'active';
    }
    let studentData;
    if (mode === "edit" && initialValues) {
      const changedFields = getChangedFields(initialValues, form);
    
      const initialDocs = Array.isArray((initialValues as any)?.documents)
        ? (initialValues as any).documents
        : [];
      if (documentsChanged || removeDocumentIds.length > 0) {
        const documentOps: any[] = [];
        const newDocuments = documents.filter(doc => !doc.id && doc.title && doc.document);
        if (newDocuments.length > 0) {
          documentOps.push([
            "create",
            newDocuments.map(d => ({
              ...d,
              document: normalizeDocumentForApi(d.document),
            })),
          ]);
        }
        if (removeDocumentIds.length > 0) {
          documentOps.push(["delete", removeDocumentIds]);
        }
        if (documentOps.length > 0) {
          changedFields.documents = documentOps;
        }
      }
    
      const siblingOps: any[] = [];
      if (selectedSiblingIds.length > 0) {
        siblingOps.push(["add", selectedSiblingIds]);
      }
      if (removeSiblingId.length > 0) {
        siblingOps.push(["remove", removeSiblingId]);
      }
      if (siblingOps.length > 0) {
        changedFields.siblings = siblingOps;
      }
    
      const photoChangedAny = photoChanged as any;
      const formAny = form as any;
      const changedFieldsAny = changedFields as any;
    
      if (photoChangedAny.studentPhoto) {
        if (formAny.studentPhoto) {
          changedFieldsAny["student_photo"] = normalizePhotoForApi(formAny.studentPhoto);
          changedFieldsAny["student_photo_filename"] = formAny["studentPhotoFilename"];
        } else {
          changedFieldsAny["student_photo"] = null;
          changedFieldsAny["student_photo_filename"] = "";
        }
      }
    
      if (changedFields.selectedClass !== undefined) {
        changedFields.class_ = changedFields.selectedClass;
        delete changedFields.selectedClass;
      }
      if (changedFields.selectedSection !== undefined) {
        changedFields.section = changedFields.selectedSection;
        delete changedFields.selectedSection;
      }
      if (changedFields.selectedHouse !== undefined) {
        changedFields.house = changedFields.selectedHouse;
        delete changedFields.selectedHouse;
      }
      if (changedFields.selectedCategory !== undefined) {
        changedFields.category = changedFields.selectedCategory;
        delete changedFields.selectedCategory;
      }
      if (changedFields.routeList !== undefined) {
        changedFields.route = changedFields.routeList;
        delete changedFields.routeList;
      }
      if (changedFields.pickupPoint !== undefined) {
        changedFields.pickup_point = changedFields.pickupPoint;
        delete changedFields.pickupPoint;
      }
      if (changedFields.medical_history !== undefined) {
        changedFields.medical_history = changedFields.medical_history;
        // delete changedFields.medical_history;
      }
    
      const initialFees = (initialValues?.selectedFees || []).map(Number);
      const currentFees = (selectedFees || []).map(Number);
      const addedFees = currentFees.filter(id => !initialFees.includes(id));
      const removedFees = initialFees.filter(id => !currentFees.includes(id));
    
      const feeOps: any[] = [];
      if (addedFees.length) {
        feeOps.push(["create", addedFees.map(id => ({ fee_master: id }))]);
      }
      if (removedFees.length) {
        // Use the actual database IDs for remove operations
        const removedIds = feesDetailIds
          .filter(item => removedFees.includes(item.fee_master))
          .map(item => item.id);
        if (removedIds.length > 0) {
          feeOps.push(["delete", removedIds]);
        }
      }
      if (feeOps.length) {
        changedFields.fees_detail = feeOps;
      }
      // Remove selectedFees from changedFields as it's now in fees_detail
      delete changedFields.selectedFees;
    
      const initialDiscounts = initialValues?.selectedDiscounts || [];
      const addedDiscounts = form.selectedDiscounts.filter(id => !initialDiscounts.includes(id));
      const removedDiscounts = initialDiscounts.filter(id => !form.selectedDiscounts.includes(id));
      const discountOps: any[] = [];
      if (addedDiscounts.length > 0) {
        discountOps.push(["create", addedDiscounts.map(id => ({ fees_discount: id }))]);
      }
      if (removedDiscounts.length > 0) {
        // Use the actual database IDs for remove operations
        const removedIds = feesDiscountDetailIds
          .filter(item => removedDiscounts.includes(item.fees_discount))
          .map(item => item.id);
        if (removedIds.length > 0) {
          discountOps.push(["delete", removedIds]);
        }
      }
      if (discountOps.length > 0) {
        changedFields.fees_discount_detail = discountOps;
      }
      // Remove selectedDiscounts from changedFields as it's now in fees_discount_detail
      delete changedFields.selectedDiscounts;
    
      const parentFieldsMap = {
        fatherName: "father_name",
        fatherPhone: "father_phone",
        fatherOccupation: "father_occupation",
        fatherAddress: "father_address",
        fatherPhoto: "father_photo",
        fatherPhotoFilename: "father_photo_filename",
        motherName: "mother_name",
        motherPhone: "mother_phone",
        motherOccupation: "mother_occupation",
        motherAddress: "mother_address",
        motherPhoto: "mother_photo",
        motherPhotoFilename: "mother_photo_filename",
        guardianName: "guardian_name",
        guardianRelation: "guardian_relation",
        guardianEmail: "guardian_email",
        guardianPhone: "guardian_phone",
        guardianOccupation: "guardian_occupation",
        guardianAddress: "guardian_address",
        guardianIs: "guardian_is",
        guardianPhoto: "guardian_photo",
        guardianPhotoFilename: "guardian_photo_filename",
      };
    
      const parentObj: any = {};
      Object.entries(parentFieldsMap).forEach(([formKey, apiKey]) => {
        if (changedFields[formKey] !== undefined) {
          parentObj[apiKey] = changedFields[formKey];
          delete changedFields[formKey];
        }
      });
      [
        ["fatherPhoto", "father_photo", "fatherPhotoFilename", "father_photo_filename"],
        ["motherPhoto", "mother_photo", "motherPhotoFilename", "mother_photo_filename"],
        ["guardianPhoto", "guardian_photo", "guardianPhotoFilename", "guardian_photo_filename"],
      ].forEach(([formKey, apiKey, fileKey, apiFileKey]) => {
        if (photoChangedAny[formKey]) {
          if (formAny[formKey]) {
            parentObj[apiKey] = normalizePhotoForApi(formAny[formKey]);
            parentObj[apiFileKey] = formAny[fileKey];
          } else {
            parentObj[apiKey] = null;
            parentObj[apiFileKey] = "";
          }
        }
      });
    
      if (Object.keys(parentObj).length > 0) {
        changedFields.parents = [["write", [parentObj]]];
      }
    
      studentData = mapKeysToSnakeCase(changedFields);
    }
    
     else {
      let trimmedBankAccountNumber: any = form.bankAccountNumber?.trim();
      let trimmedNationalIdNumber: any = form.nationalIdNumber?.trim();
      let trimmedLocalIdNumber: any = form.localIdNumber?.trim();
      if (trimmedBankAccountNumber === "") {
        trimmedBankAccountNumber = null;
      }
      if (trimmedNationalIdNumber === "") {
        trimmedNationalIdNumber = null;
      }
      if (trimmedLocalIdNumber === "") {
        trimmedLocalIdNumber = null;
      }
  
      const { bankAccountNumber, nationalIdNumber, localIdNumber, ...filteredRestForm } = restForm;
      const parentFields = [
        "fatherName",
        "fatherPhone",
        "fatherOccupation",
        "fatherAddress",
        "fatherPhoto",
        "fatherPhotoFilename",
        "motherName",
        "motherPhone",
        "motherOccupation",
        "motherAddress",
        "motherPhoto",
        "motherPhotoFilename",
        "guardianName",
        "guardianRelation",
        "guardianEmail",
        "guardianPhone",
        "guardianOccupation",
        "guardianAddress",
        "guardianIs",
        "guardianPhoto",
        "guardianPhotoFilename",
      ];

      const { ...filteredFormWithoutParents } = Object.fromEntries(
        Object.entries(filteredRestForm).filter(([key]) => !parentFields.includes(key))
      );

      
      studentData = mapKeysToSnakeCase({
        ...filteredFormWithoutParents,
        ...(trimmedBankAccountNumber && { bank_account_number: trimmedBankAccountNumber }),
        ...(trimmedNationalIdNumber && { national_id_number: trimmedNationalIdNumber }),
        ...(trimmedLocalIdNumber && { local_id_number: trimmedLocalIdNumber }),
        admission_no: form.admissionNo,
        category: selectedCategory,
        class_: selectedClass,
        section: selectedSection,
        house: selectedHouse,
        hostel: form.hostel,
        room: form.room,
        route: routeList,
        pickup_point: pickupPoint,
        medical_history: form.medical_history,
        status,
        fees_detail: selectedFees.length > 0 ? [["create", selectedFees.map(id => ({ fee_master: id }))]] : [],
        fees_discount_detail: selectedDiscounts.length > 0 ? [["create", selectedDiscounts.map(id => ({ fees_discount: id }))]] : [],
        documents: [
          [
            "create",
            documents
              .filter((d) => !d.id && d.title && d.document)
              .map((d) => ({
                ...d,
                document: normalizeDocumentForApi(d.document),
              })),
          ],
          ...(removeDocumentIds.length > 0 ? [["delete", removeDocumentIds]] : []),
        ],
        siblings: selectedSiblingIds.length > 0 ? [["add", selectedSiblingIds]] : [],
        student_photo: normalizePhotoForApi(form.studentPhoto),
        student_photo_filename: form.studentPhotoFilename,
        parents: [
          [
            "create",
            [
              {
                father_name: form.fatherName,
                father_phone: form.fatherPhone,
                father_occupation: form.fatherOccupation,
                father_address: form.guardianAddress, 
                father_photo: normalizePhotoForApi(form.fatherPhoto),
                father_photo_filename: form.fatherPhotoFilename,
                mother_photo: normalizePhotoForApi(form.motherPhoto),
                mother_photo_filename: form.motherPhotoFilename,
                mother_name: form.motherName,
                mother_phone: form.motherPhone,
                mother_occupation: form.motherOccupation,
                mother_address: form.guardianAddress, 
                guardian_name: guardianName,
                guardian_relation: guardianRelation,
                guardian_email: guardianEmail,
                guardian_phone: guardianPhone,
                guardian_occupation: guardianOccupation,
                guardian_address: guardianAddress,
                guardian_is: form.guardianIs,
                guardian_photo: normalizePhotoForApi(guardianPhoto),
                guardian_photo_filename: guardianPhotoFilename,
              },
            ],
          ],
        ],
      
      });
    }

    // In "add" mode, convert all empty strings to null before submitting
    if (mode === "add") {
      studentData = convertEmptyStringsToNull(studentData);
    }

    await onSubmit(studentData);
  };

  const handleSaveConfirm = async () => {
    setSaveModalOpen(false);
    await submitForm();
  };

  const handleSaveCancel = () => {
    setSaveModalOpen(false);
  };

  useEffect(() => {
    if (form.guardianAddressIsCurrent === 'true') {
      setForm(f => f.currentAddress !== f.guardianAddress ? { ...f, currentAddress: f.guardianAddress } : f);
    }
  }, [form.guardianAddress, form.guardianAddressIsCurrent]);

  useEffect(() => {
    if (form.permanentAddressIsCurrent === 'true') {
      setForm(f => f.permanentAddress !== f.currentAddress ? { ...f, permanentAddress: f.currentAddress } : f);
    }
  }, [form.currentAddress, form.permanentAddressIsCurrent]);

  const isDirty = JSON.stringify(form) !== JSON.stringify({ ...defaultFormState, ...(initialValues || {}) });

  // Validation function to check if all required fields are filled
  const isFormValid = () => {
    // Check number fields (IDs)
    if (!form.selectedClass || !form.selectedSection) {
      return false;
    }

    // Check string fields
    const stringFields = [
      form.firstName,
      form.gender,
      form.dateOfBirth,
      form.email,
      form.guardianIs,
      form.guardianName,
      form.guardianEmail,
      form.guardianPhone
    ];

    const stringFieldsValid = stringFields.every(field => {
      return field && field.trim() !== '';
    });

    if (!stringFieldsValid) return false;

    //checking if garudianis fieldd is chosen or not
    if(!form.guardianIs) return false;

    // Conditional validation based on guardianIs
    if (form.guardianIs === 'father') {
      if (!form.fatherName || !form.fatherName.trim() || !form.fatherPhone || !form.fatherPhone.trim()) {
        return false;
      }
    }

    if (form.guardianIs === 'mother') {
      if (!form.motherName || !form.motherName.trim() || !form.motherPhone || !form.motherPhone.trim()) {
        return false;
      }
    }

    return true;
  };

  const handleCancel = () => {
    if (initialValues) {
      const normalizedInitial = normalizeInitialValues(initialValues);
      setForm({ ...defaultFormState, ...normalizedInitial });
    } else {
      setForm({ ...defaultFormState });
    }
    setDocuments(
      mode === "edit" && initialValues?.documents
        ? initialValues.documents.map(doc => ({
            id: doc.id,
            title: doc.title || "",
            document: doc.document || "",
            document_filename: doc.document_filename || "",
            document_url: doc.document_url || ""
          }))
        : [{ title: "", document: "", document_filename: "", document_url: "" }]
    );
    setRemoveDocumentIds([]);
  };

  const removeSibling = (siblingId: number) => {
    setRemoveSiblingID(prev => {
      if (!prev.includes(siblingId)) {
        return [...prev, siblingId];
      }
      return prev;
    });
    setSelectedSiblingIds(prev => prev.filter(id => id !== siblingId));
    setSiblingList(prev => prev.filter(sibling => sibling.id !== siblingId));
  };

  return (
    <form onSubmit={handleSave} className="space-y-8 w-full max-w-6xl mx-auto">
      <Card title={<span className="font-semibold text-lg text-[#4E99AD]">{t("studentInformation.studentAdmission.studentDetails")}</span>} className="mb-8 w-full">
        <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-y-6 gap-x-8 px-2 py-4">
          {mode === "edit" && (
            <FormInput
              label={t("studentInformation.studentAdmission.AdmissionNo")}
              type="text"
                value={form.admissionNo}
              onChange={() => {}}
              readOnly
              // sx={{ backgroundColor: '#f3f4f6' }}
              />
          )}
          <FormInput
            label={t("studentInformation.studentAdmission.RollNumber")}
            type="text"
              value={form.rollNumber}
            onChange={(value) => setForm(f => ({ ...f, rollNumber: value as string }))}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.Class")}
            type="select"
              value={form.selectedClass ?? ""}
            onChange={(value) => setForm(f => ({ ...f, selectedClass: Number(value) || null }))}
            options={classList.map(cls => ({ value: cls.id, label: cls.name }))}
            placeholder={t("studentInformation.studentAdmission.SelectClass")}
            required
          />
          <FormInput
            label={t("studentInformation.studentAdmission.Section")}
            type="select"
              value={form.selectedSection ?? ""}
            onChange={(value) => setForm(f => ({ ...f, selectedSection: Number(value) || null }))}
            options={filteredSections.map(sec => ({ value: sec.id, label: sec.name }))}
            placeholder={t("studentInformation.studentAdmission.SelectSection")}
            required
          />
          <FormInput
            label={t("studentInformation.studentAdmission.FirstName")}
            type="text"
              value={form.firstName}
            onChange={(value) => setForm(f => ({ ...f, firstName: value as string }))}
            onlyAlphabets
            allowedSpecialChars=" '-"
            required
          />
          <FormInput
            label={t("studentInformation.studentAdmission.LastName")}
            type="text"
              value={form.lastName}
            onChange={(value) => setForm(f => ({ ...f, lastName: value as string }))}
            onlyAlphabets
            allowedSpecialChars=" '-"
          />
          <FormInput
            label={t("studentInformation.studentAdmission.Gender")}
            type="select"
              value={form.gender}
            onChange={(value) => setForm(f => ({ ...f, gender: value as string }))}
            options={[
              { value: 'male', label: 'Male' },
              { value: 'female', label: 'Female' },
              { value: 'other', label: 'Other' }
            ]}
            placeholder={t("studentInformation.studentAdmission.SelectGender")}
            required
          />
          <FormInput
            label={t("studentInformation.studentAdmission.DateofBirth")}
              type="date"
              value={form.dateOfBirth}
            onChange={(value) => {
              const dateValue = value ? (value as any).format('YYYY-MM-DD') : '';
              setForm(f => ({ ...f, dateOfBirth: dateValue }));
            }}
            disableFuture
            required
          />
          <FormInput
            label={t("studentInformation.studentAdmission.Category")}
            type="select"
              value={form.selectedCategory ?? ""}
            onChange={(value) => setForm(f => ({ ...f, selectedCategory: Number(value) || null }))}
            options={categoryList.map(cat => ({ value: cat.id, label: cat.name }))}
            placeholder={t("studentInformation.studentAdmission.SelectCategory")}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.Religion")}
            type="text"
              value={form.religion}
            onChange={(value) => setForm(f => ({ ...f, religion: value as string }))}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.Caste")}
            type="text"
              value={form.caste}
            onChange={(value) => setForm(f => ({ ...f, caste: value as string }))}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.MobileNumber")}
            type="text"
              value={form.mobileNumber}
            onChange={(value) => setForm(f => ({ ...f, mobileNumber: value as string }))}
            allowedSpecialChars="()+-  "
            includeNumbers
            includeAlphabets={false}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.Email")}
              type="email"
              value={form.email}
            onChange={(value) => setForm(f => ({ ...f, email: value as string }))}
            required
            />
          
          <FormInput
            label={t("studentInformation.studentAdmission.AdmissionDate")}
              type="date"
              value={form.admission_date}
            onChange={(value) => {
              const dateValue = value ? (value as any).format('YYYY-MM-DD') : '';
              setForm(f => ({ ...f, admission_date: dateValue }));
            }}
            disableFuture
          />
          <div className="col-span-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">{t("studentInformation.studentAdmission.StudentPhoto")}</label>
            {!form.studentPhoto ? (
              <input
                type="file"
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => e.target.files && handlePhotoChange('studentPhoto', e.target.files[0])}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-[#4E99AD] focus:ring-2 focus:ring-[#4E99AD]/20"
              />
            ) : (
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs text-gray-500 truncate max-w-xs">
                  {form.studentPhotoFilename || t("studentInformation.studentAdmission.StudentPhotoLabel")}
                </span>
                <button
                  type="button"
                  onClick={() => { setPreviewSrc(form.studentPhoto || null); setPreviewOpen(true); }}
                  title={t("studentInformation.studentAdmission.Preview")}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  <FiEye size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForm(f => ({ ...f, studentPhoto: null, studentPhotoFilename: "" }));
                    setPhotoChanged(prev => ({ ...prev, studentPhoto: true }));
                  }}
                  title="Remove"
                  className="p-1 text-red-500 hover:bg-red-50 rounded ml-2"
                >
                  <FiX size={20} />
                </button>
              </div>
            )}
          </div>
          <FormInput
            label={t("studentInformation.studentAdmission.BloodGroup")}
            type="select"
              value={form.bloodGroup}
            onChange={(value) => setForm(f => ({ ...f, bloodGroup: value as string }))}
            options={[
              { value: 'A+', label: 'A+' },
              { value: 'A-', label: 'A-' },
              { value: 'B+', label: 'B+' },
              { value: 'B-', label: 'B-' },
              { value: 'AB+', label: 'AB+' },
              { value: 'AB-', label: 'AB-' },
              { value: 'O+', label: 'O+' },
              { value: 'O-', label: 'O-' }
            ]}
            placeholder={t("studentInformation.studentAdmission.SelectBloodGroup")}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.House")}
            type="select"
              value={form.selectedHouse ?? ""}
            onChange={(value) => setForm(f => ({ ...f, selectedHouse: Number(value) || null }))}
            options={houseList.map(house => ({ value: house.id, label: house.name }))}
            placeholder={t("studentInformation.studentAdmission.SelectHouse")}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.Height(cm)")}
            type="number"
              value={form.height === null ? '' : form.height}
            onChange={(value) => setForm(f => ({ ...f, height: value as number | null }))}
            decimal={2}
            min={0}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.Weight(kg)")}
            type="number"
              value={form.weight === null ? '' : form.weight}
            onChange={(value) => setForm(f => ({ ...f, weight: value as number | null }))}
            decimal={2}
            min={0}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.MeasurementDate")}
              type="date"
              value={form.measurementDate}
            onChange={(value) => {
              const dateValue = value ? (value as any).format('YYYY-MM-DD') : '';
              setForm(f => ({ ...f, measurementDate: dateValue }));
            }}
            />

          <FormInput
            label={t("studentInformation.studentAdmission.MedicalHistory")}
            type="text"
            value={form.medical_history}
            onChange={(value) => setForm(f => ({ ...f, medical_history: value as string }))}
          />

          <div className="flex items-center gap-2 mt-2">
            <span
              className="text-[#4E99AD] font-semibold cursor-pointer hover:underline"
              onClick={() => setSiblingModalOpen(true)}
              style={{ userSelect: 'none' }}
            >
              {t("studentInformation.studentAdmission.+AddSibling")}
            </span>
          </div>
          
        </div>

      </Card>
      {siblingList.length > 0 && (
        <Card title={<span className="font-semibold text-lg text-[#4E99AD]">{t("studentInformation.studentAdmission.Siblings")}</span>} className="mb-8 w-full">
          <div className="bg-white p-4 rounded-md w-full">
            <div className="flex font-medium border-b border-[#4E99AD]/20 pb-2 mb-2">
              <span className="w-8 text-xs font-medium text-gray-500">{t("studentInformation.studentAdmission.#")}</span>
              <span className="flex-1 text-xs font-medium text-gray-500">{t("studentInformation.studentAdmission.Name")}</span>
              <span className="flex-1 text-xs font-medium text-gray-500">{t("studentInformation.studentAdmission.Class")}</span>
              <span className="flex-1 text-xs font-medium text-gray-500">{t("studentInformation.studentAdmission.Section")}</span>
              <span className="w-8 text-xs font-medium text-gray-500"></span>
            </div>
            {siblingList.map((sib, idx) => (
              <div key={sib.id || idx} className="flex items-center border-b last:border-b-0 py-2 text-sm text-gray-700">
                <span className="w-8">{idx + 1}</span>
                <span className="flex-1">{sib?.first_name || sib.name}</span>
                <span className="flex-1">{classList.find(cls => cls.id === Number(sib?.class_ || sib?.class))?.name || sib.class}</span>
                <span className="flex-1">{sectionList.find(sec => sec.id === Number(sib?.section))?.name || sib.section}</span>
                <button
                  type="button"
                  onClick={() => removeSibling(sib.id)}
                  title={t("studentInformation.studentAdmission.Remove")}
                  className="p-1 text-red-500 hover:bg-red-50 rounded"
                >
                  <FiX size={20} />
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card title={<span className="font-semibold text-lg text-[#4E99AD]">{t("studentInformation.studentAdmission.TransportDetails")}</span>} className="mb-8 w-full">
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8 px-2 py-4">
          <FormInput
            label={t("studentInformation.studentAdmission.RouteList")}
            type="select"
            value={form.routeList ?? ""}
            onChange={(value) => setForm(f => ({ 
              ...f, 
              routeList: Number(value) || null,
              pickupPoint: null // Clear pickup point when route changes
            }))}
            options={routeListState.map((route: any) => ({ value: route.id, label: route.name }))}
            placeholder={t("studentInformation.studentAdmission.SelectRoute")}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.PickupPoint")}
            type="select"
            value={form.pickupPoint ?? ""}
            onChange={(value) => setForm(f => ({ ...f, pickupPoint: Number(value) || null }))}
            options={pickupPointState.map((point: any) => ({ value: point.id, label: point.name }))}
            placeholder={t("studentInformation.studentAdmission.SelectPickupPoint")}
            disabled={!form.routeList}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.FeesMonth")}
            type="select"
              value={form.feesMonth}
            onChange={(value) => setForm(f => ({ ...f, feesMonth: value as string }))}
            options={[
              "january", "february", "march", "april", "may", "june",
              "july", "august", "september", "october", "november", "december"
            ].map(month => ({ value: month, label: month.charAt(0).toUpperCase() + month.slice(1) }))}
            placeholder={t("studentInformation.studentAdmission.SelectFeesMonth")}
          />
        </div>
      </Card>

      <Card title={<span className="font-semibold text-lg text-[#4E99AD]">{t("studentInformation.studentAdmission.HostelDetails")}</span>} className="mb-8 w-full">
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8 px-2 py-4">
          <FormInput
            label={t("studentInformation.studentAdmission.Hostel")}
            type="select"
            value={form.hostel ?? ""}
            onChange={(value) => setForm(f => ({ 
              ...f, 
              hostel: Number(value) || null,
              room: null // Clear room when hostel changes
            }))}
            options={hostelListState.map((hostel: any) => ({ value: hostel.id, label: hostel.name }))}
            placeholder={t("studentInformation.studentAdmission.SelectHostel")}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.RoomNo.")}
            type="select"
            value={form.room ?? ""}
            onChange={(value) => setForm(f => ({ ...f, room: Number(value) || null }))}
            options={roomListState.map((room: any) => ({ value: room.id, label: room.name }))}
            placeholder={t("studentInformation.studentAdmission.SelectRoom")}
            disabled={!form.hostel}
          />
        </div>
      </Card>

      <Card title={<span className="font-semibold text-lg text-[#4E99AD]">{t("studentInformation.studentAdmission.FeesDetails")}</span>} className="mb-8 w-full">
        <div className="bg-white p-4 rounded-md w-full overflow-x-auto">
          <div className="flex font-medium border-b border-[#4E99AD]/20 pb-2 mb-2">
            <span className="w-8"></span>
            <span className="w-8 text-xs font-bold text-gray-500"></span>
            <span className="flex-1 text-xs font-bold text-gray-500">{t("studentInformation.studentAdmission.FeesGroup")}</span>
            <span className="w-28 text-right text-xs font-bold text-gray-500">{t("studentInformation.studentAdmission.Amount")}</span>
          </div>
          {Object.values(groupedFees).map((group: any) => {
            const isExpanded = expandedGroups.has(group.groupId);
            return (
              <React.Fragment key={group.groupId}>
                <div className="flex items-center border-b last:border-b-0 py-2 text-sm text-gray-700">
                  <span
                    className="w-8 flex justify-center cursor-pointer text-[#4E99AD] font-bold"
                    onClick={() => toggleGroup(group.groupId)}
                  >
                    {isExpanded ? '-' : '+'}
                  </span>
                  <span className="w-8 flex justify-center">
                    <input
                      type="checkbox"
                      checked={group.feeIds.every((id: number) => form.selectedFees.includes(id))}
                      onChange={e => {
                        setForm(f => ({
                          ...f,
                          selectedFees: e.target.checked
                            ? [...f.selectedFees, ...group.feeIds.filter((id: number) => !f.selectedFees.includes(id))]
                            : f.selectedFees.filter(id => !group.feeIds.includes(id))
                        }));
                      }}
                      className="mr-2 accent-[#4E99AD]"
                    />
                  </span>
                  <span className="flex-1">{group.groupName}</span>
                  <span className="w-28 text-right font-semibold">{Number(group.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                {isExpanded && (
                  <div className="pl-16">
                    <div className="flex font-medium border-b border-[#4E99AD]/20 pb-2 mb-2 text-xs text-gray-500">
                      <span className="flex-1 pt-2">{t("studentInformation.studentAdmission.FeesType")}</span>
                      <span className="flex-1 pt-2">{t("studentInformation.studentAdmission.DueDate")}</span>
                      <span className="w-28 text-right pt-2">{t("studentInformation.studentAdmission.Amount")} ({currencySymbol})</span>
                    </div>
                    {groupDetails[group.groupId] && groupDetails[group.groupId].length > 0 ? (
                      groupDetails[group.groupId].map((master, idx) => (
                        <div key={idx} className="flex items-center border-b last:border-b-0 py-2 text-sm text-gray-700">
                          <span className="flex-1">{master["fees_type."]?.name || "N/A"}</span>
                          <span className="flex-1">
                            {master.due_date
                              ? new Date(master.due_date.year, master.due_date.month - 1, master.due_date.day).toLocaleDateString()
                              : 'N/A'}
                          </span>
                          <span className="w-28 text-right">
                            {Number(master.amount?.decimal || master.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="py-2 text-sm text-gray-500">{t("studentInformation.studentAdmission.Nodetailsavailable")}</div>
                    )}
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </Card>

      <Card title={<span className="font-semibold text-lg text-[#4E99AD]">{t("studentInformation.studentAdmission.FeesDiscountDetails")}</span>} className="mb-8 w-full">
        <div className="bg-white p-4 rounded-md w-full overflow-x-auto">
          <div className="flex font-medium border-b border-[#4E99AD]/20 pb-2 mb-2">
            <span className="flex-1 text-xs font-bold text-gray-500">{t("studentInformation.studentAdmission.Name")}</span>
            <span className="flex-1 text-xs font-bold text-gray-500">{t("studentInformation.studentAdmission.DiscountCode")}</span>
            <span className="flex-1 text-xs font-bold text-gray-500">{t("studentInformation.studentAdmission.Type")}</span>
            <span className="w-28 text-right text-xs font-bold text-gray-500">{t("studentInformation.studentAdmission.Amount")}</span>
          </div>
          {discountsList.map(discount => {
            let amount;
            if(discount.discount_type === "fixed") {
              amount = discount.amount?.decimal || discount.amount || 0;
            } else {
              amount = discount.percentage?.decimal || discount.amount || 0;
            }
            
            return (
              <div key={discount.id} className="flex items-center border-b last:border-b-0 py-2 text-sm text-gray-700">
                <span className="w-8 flex justify-center">
                  <input
                    type="checkbox"
                    checked={form.selectedDiscounts.includes(discount.id)}
                    onChange={e => {
                      setForm(f => ({
                        ...f,
                        selectedDiscounts: e.target.checked
                          ? [...f.selectedDiscounts, discount.id]
                          : f.selectedDiscounts.filter(id => id !== discount.id)
                      }));
                    }}
                    className="mr-2 accent-[#4E99AD]"
                  />
                </span>
                <span className="flex-1">{discount.name}</span>
                <span className="flex-1">{discount.discount_code}</span>
                <span className="flex-1">{discount.discount_type}</span>
                <span className="w-28 text-right font-semibold">{Number(amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            );
          })}
        </div>
      </Card>

      <Card title={<span className="font-semibold text-lg text-[#4E99AD]">{t("studentInformation.studentAdmission.Parent&GuardianDetails")}</span>} className="mb-8 w-full">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          <FormInput
            label={t("studentInformation.studentAdmission.FatherName")}
            type="text"
              value={form.fatherName}
            onChange={(value) => {
              setForm(f => {
                const newForm = { ...f, fatherName: value as string };
                if (f.guardianIs === "father") {
                  newForm.guardianName = value as string;
                }
                return newForm;
              });
            }}
            onlyAlphabets
            allowedSpecialChars=" '-"
            required={form.guardianIs === "father"}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.FatherPhone")}
            type="text"
              value={form.fatherPhone}
            onChange={(value) => {
              setForm(f => {
                const newForm = { ...f, fatherPhone: value as string };
                if (f.guardianIs === "father") {
                  newForm.guardianPhone = value as string;
                }
                return newForm;
              });
            }}
            allowedSpecialChars="()+-  "
            includeNumbers
            includeAlphabets={false}
            required={form.guardianIs === "father"}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.FatherOccupation")}
            type="text"
              value={form.fatherOccupation}
            onChange={(value) => setForm(f => ({ ...f, fatherOccupation: value as string }))}
            />
          <div className="col-span-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">{t("studentInformation.studentAdmission.FatherPhoto")}</label>
            {!form.fatherPhoto ? (
              <Input
                type="file"
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => e.target.files && handlePhotoChange('fatherPhoto', e.target.files[0])}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-[#4E99AD] focus:ring-2 focus:ring-[#4E99AD]/20"
              />
            ) : (
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs text-gray-500 truncate max-w-xs">
                  {form.fatherPhotoFilename || t("studentInformation.studentAdmission.FatherPhotoLabel")}
                </span>
                <button
                  type="button"
                  onClick={() => { setPreviewSrc(form.fatherPhoto || null); setPreviewOpen(true); }}
                  title={t("studentInformation.studentAdmission.Preview")}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  <FiEye size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForm(f => ({ ...f, fatherPhoto: null, fatherPhotoFilename: "" }));
                    setPhotoChanged(prev => ({ ...prev, fatherPhoto: true }));
                  }}
                  title={t("studentInformation.studentAdmission.Remove")}
                  className="p-1 text-red-500 hover:bg-red-50 rounded ml-2"
                >
                  <FiX size={20} />
                </button>
              </div>
            )}
          </div>
          <FormInput
            label={t("studentInformation.studentAdmission.MotherName")}
            type="text"
              value={form.motherName}
            onChange={(value) => {
              setForm(f => {
                const newForm = { ...f, motherName: value as string };
                if (f.guardianIs === "mother") {
                  newForm.guardianName = value as string;
                }
                return newForm;
              });
            }}
            onlyAlphabets
            allowedSpecialChars=" '-"
            required={form.guardianIs === "mother"}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.MotherPhone")}
            type="text"
              value={form.motherPhone}
            onChange={(value) => {
              setForm(f => {
                const newForm = { ...f, motherPhone: value as string };
                if (f.guardianIs === "mother") {
                  newForm.guardianPhone = value as string;
                }
                return newForm;
              });
            }}
            allowedSpecialChars="()+-  "
            includeNumbers
            includeAlphabets={false}
            required={form.guardianIs === "mother"}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.MotherOccupation")}
            type="text"
              value={form.motherOccupation}
            onChange={(value) => setForm(f => ({ ...f, motherOccupation: value as string }))}
            />
          <div className="col-span-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">{t("studentInformation.studentAdmission.MotherPhoto")}</label>
            {!form.motherPhoto ? (
              <Input
                type="file"
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => e.target.files && handlePhotoChange('motherPhoto', e.target.files[0])}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-[#4E99AD] focus:ring-2 focus:ring-[#4E99AD]/20"
              />
            ) : (
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs text-gray-500 truncate max-w-xs">
                  {form.motherPhotoFilename || t("studentInformation.studentAdmission.MotherPhoto")}
                </span>
                <button
                  type="button"
                  onClick={() => { setPreviewSrc(form.motherPhoto || null); setPreviewOpen(true); }}
                  title={t("studentInformation.studentAdmission.Preview")}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  <FiEye size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForm(f => ({ ...f, motherPhoto: null, motherPhotoFilename: "" }));
                    setPhotoChanged(prev => ({ ...prev, motherPhoto: true }));
                  }}
                  title={t("studentInformation.studentAdmission.Remove")}
                  className="p-1 text-red-500 hover:bg-red-50 rounded ml-2"
                >
                  <FiX size={20} />
                </button>
              </div>
            )}
          </div>
          <div className="col-span-4 flex gap-4 items-center">
            <label className="font-semibold">{t("studentInformation.studentAdmission.IfGuardianIs*")}</label>
            <input
              type="radio"
              name={t("studentInformation.studentAdmission.guardian")}
              checked={form.guardianIs === "father"}
              onChange={() => setForm(f => ({
                ...f,
                guardianIs: "father",
                guardianRelation: "Father",
                guardianName: f.fatherName,
                guardianPhone: f.fatherPhone
              }))}
              className="accent-[#4E99AD]"
            /> {t("studentInformation.studentAdmission.Father")}
            <input
              type="radio"
              name={t("studentInformation.studentAdmission.guardian")}
              checked={form.guardianIs === "mother"}
              onChange={() => setForm(f => ({
                ...f,
                guardianIs: "mother",
                guardianRelation: "Mother",
                guardianName: f.motherName,
                guardianPhone: f.motherPhone
              }))}
              className="accent-[#4E99AD]"
            /> {t("studentInformation.studentAdmission.Mother")}
            <input
              type="radio"
              name={t("studentInformation.studentAdmission.guardian")}
              checked={form.guardianIs === "other"}
              className="accent-[#4E99AD]"
              onChange={() => setForm(f => ({ ...f, guardianIs: "other", guardianRelation: "" }))}
            /> {t("studentInformation.studentAdmission.Other")}
          </div>
          <FormInput
            label={t("studentInformation.studentAdmission.GuardianName")}
            type="text"
            value={form.guardianName}
            onChange={(value) => setForm(f => ({ ...f, guardianName: value as string }))}
            onlyAlphabets
            allowedSpecialChars=" '-"
            required
          />
          <FormInput
            label={t("studentInformation.studentAdmission.GuardianRelation")}
            type="text"
            value={form.guardianRelation}
            onChange={(value) => setForm(f => ({ ...f, guardianRelation: value as string }))}
            onlyAlphabets
            allowedSpecialChars=" '-"
          />
          <FormInput
            label={t("studentInformation.studentAdmission.GuardianEmail")}
            type="email"
            required={true}
            value={form.guardianEmail}
            onChange={(value) => setForm(f => ({ ...f, guardianEmail: value as string }))}
          />
          <div className="col-span-1">
            <label className="block text-sm font-medium text-gray-700 mb-1">{t("studentInformation.studentAdmission.GuardianPhoto")}</label>
            {!form.guardianPhoto ? (
              <Input
                type="file"
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => e.target.files && handlePhotoChange('guardianPhoto', e.target.files[0])}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:border-[#4E99AD] focus:ring-2 focus:ring-[#4E99AD]/20"
              />
            ) : (
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs text-gray-500 truncate max-w-xs">
                  {form.guardianPhotoFilename || t("studentInformation.studentAdmission.GuardianPhoto")}
                </span>
                <button
                  type="button"
                  onClick={() => { setPreviewSrc(form.guardianPhoto || null); setPreviewOpen(true); }}
                  title={t("studentInformation.studentAdmission.Preview")}
                  className="p-1 hover:bg-gray-100 rounded"
                >
                  <FiEye size={20} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForm(f => ({ ...f, guardianPhoto: null, guardianPhotoFilename: "" }));
                    setPhotoChanged(prev => ({ ...prev, guardianPhoto: true }));
                  }}
                  title={t("studentInformation.studentAdmission.Remove")}
                  className="p-1 text-red-500 hover:bg-red-50 rounded ml-2"
                >
                  <FiX size={20} />
                </button>
              </div>
            )}
          </div>
          <FormInput
            label={t("studentInformation.studentAdmission.GuardianPhone")}
            type="text"
            value={form.guardianPhone}
            onChange={(value) => setForm(f => ({ ...f, guardianPhone: value as string }))}
            allowedSpecialChars="()+-  "
            includeNumbers
            includeAlphabets={false}
            required
          />
          <FormInput
            label={t("studentInformation.studentAdmission.GuardianOccupation")}
            type="text"
            value={form.guardianOccupation}
            onChange={(value) => setForm(f => ({ ...f, guardianOccupation: value as string }))}
          />
          <div className="col-span-2">
            <FormInput
              label={t("studentInformation.studentAdmission.GuardianAddress")}
              type="text"
              value={form.guardianAddress}
              onChange={(value) => setForm(f => ({ ...f, guardianAddress: value as string }))}
            />
          </div>
        </div>
      </Card>

      <Card title={<span className="font-semibold text-lg text-[#4E99AD]">{t("studentInformation.studentAdmission.AddressDetails")}</span>} className="mb-8 w-full">
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-8 items-start px-2 py-4">
          <div className="flex items-center mb-1">
            <input
              type="checkbox"
              id="guardianAddressIsCurrent"
              checked={form.guardianAddressIsCurrent === 'true'}
              onChange={e => setForm(f => ({
                ...f,
                guardianAddressIsCurrent: e.target.checked ? 'true' : 'false'
              }))}
              className="mr-2 accent-[#4E99AD]"
            />
            <label htmlFor="guardianAddressIsCurrent" className="text-sm">{t("studentInformation.studentAdmission.IfGuardianAddressIsCurrentAddress")}</label>
          </div>
          <div className="flex items-center mb-1">
            <input
              type="checkbox"
              id="permanentAddressIsCurrent"
              checked={form.permanentAddressIsCurrent === 'true'}
              onChange={e => setForm(f => ({
                ...f,
                permanentAddressIsCurrent: e.target.checked ? 'true' : 'false'
              }))}
              className="mr-2 accent-[#4E99AD]"
            />
            <label htmlFor="permanentAddressIsCurrent" className="text-sm">{t("studentInformation.studentAdmission.IfPermanentAddressIsCurrentAddress")}</label>
          </div>
          <div className="col-span-1">
            <FormInput
              label={t("studentInformation.studentAdmission.CurrentAddress")}
              type="text"
              value={form.currentAddress}
              onChange={(value) => setForm(f => ({
                ...f,
                currentAddress: value as string,
                ...(f.guardianAddressIsCurrent === 'true' ? { guardianAddressIsCurrent: 'false' } : {})
              }))}
            />
          </div>
          <div className="col-span-1">
            <FormInput
              label={t("studentInformation.studentAdmission.PermanentAddress")}
              type="text"
              value={form.permanentAddress}
              onChange={(value) => setForm(f => ({
                ...f,
                permanentAddress: value as string,
                ...(f.permanentAddressIsCurrent === 'true' ? { permanentAddressIsCurrent: 'false' } : {})
              }))}
            />
          </div>
        </div>
      </Card>

      <Card title={<span className="font-semibold text-lg text-[#4E99AD]">{t("studentInformation.studentAdmission.OtherDetails")}</span>} className="mb-8 w-full">
        <div className="w-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-y-6 gap-x-8 px-2 py-4">
          <FormInput
            label={t("studentInformation.studentAdmission.BankAccountNumber")}
            type="text"
            value={form.bankAccountNumber}
            onChange={(value) => setForm(f => ({ ...f, bankAccountNumber: value as string }))}
            allowedSpecialChars=""
            includeNumbers
            includeAlphabets={false}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.BankName")}
            type="text"
            value={form.bankName}
            onChange={(value) => setForm(f => ({ ...f, bankName: value as string }))}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.IFSCCode")}
            type="text"
            value={form.ifscCode}
            onChange={(value) => setForm(f => ({ ...f, ifscCode: value as string }))}
            onlyAlphaNumeric
          />
          <FormInput
            label={t("studentInformation.studentAdmission.NationalIDNumber")}
            type="text"
            value={form.nationalIdNumber}
            onChange={(value) => setForm(f => ({ ...f, nationalIdNumber: value as string }))}
            onlyAlphaNumeric
          />
          <FormInput
            label={t("studentInformation.studentAdmission.LocalIDNumber")}
            type="text"
            value={form.localIdNumber}
            onChange={(value) => setForm(f => ({ ...f, localIdNumber: value as string }))}
            onlyAlphaNumeric
          />

          <FormInput
            label={t("studentInformation.studentAdmission.PreviousSchoolDetails")}
            type="text"
            value={form.previousSchoolDetails}
            onChange={(value) => setForm(f => ({ ...f, previousSchoolDetails: value as string }))}
          />
          <FormInput
            label={t("studentInformation.studentAdmission.Note")}
            type="text"
            value={form.note}
            onChange={(value) => setForm(f => ({ ...f, note: value as string }))}
          />

`      <div className="flex flex-col gap-2">
        <label className="font-medium">
          {t("studentInformation.studentAdmission.RTE")}
        </label>

        <div className="flex gap-6">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="rte"
              value="yes"
              checked={form.rte === true}
              onChange={() => setForm(f => ({ ...f, rte: true }))}
              className="accent-[#4E99AD]"
            />
            <span>Yes</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="rte"
              value="no"
              checked={form.rte === false}
              onChange={() => setForm(f => ({ ...f, rte: false }))}
              className="accent-[#4E99AD]"
            />
            <span>No</span>
          </label>
        </div>
      </div>`

        </div>
      </Card>

    <div className="w-full rounded-xl border border-gray-100 bg-white text-gray-900 shadow mb-8">

      <div className="w-full space-y-1.5 p-6">
        <div className="flex items-center justify-between w-full font-medium text-accent leading-none text-xl">

          <span className="font-semibold text-lg text-[#4E99AD]">
            {t("studentInformation.studentAdmission.UploadDocuments")}
          </span>

          <button
            type="button"
            className="text-[#4E99AD] text-lg font-semibold cursor-pointer flex items-center justify-center"
            onClick={addDocumentRow}
          >
            {t("studentInformation.studentAdmission.+AddDocument")}
          </button>

        </div>
      </div>

      <div className="w-full p-6 pt-0">

        <div className="bg-white p-4 rounded-md w-full">

          <div className="flex items-center justify-between border-b border-[#4E99AD]/20 pb-2 mb-2">
            <div className="flex font-medium text-xs text-gray-500 w-full">
              <span className="w-8">{t("studentInformation.studentAdmission.#")}</span>
              <span className="flex-1">{t("studentInformation.studentAdmission.Title")}</span>
              <span className="flex-1">{t("studentInformation.studentAdmission.Document")}</span>
            </div>
          </div>

          {(documents || []).map((doc: Document, idx: number) => (
            <div
              key={doc.id || idx}
              className="flex items-center last:border-b-0 py-2 text-sm text-gray-700 flex-wrap"
            >
              <span className="w-8">{idx + 1}</span>

              <input
                className="flex-1 border border-gray-200 rounded px-2 py-1 mr-2 
                          focus:outline-none focus:border-[#4E99AD]/20 focus:ring-2 focus:ring-[#4E99AD]"
                placeholder={t("studentInformation.studentAdmission.Title")}
                value={doc.title}
                onChange={e => handleDocumentChange(idx, "title", e.target.value)}
              />

              {!doc.document_url ? (
                <input
                  type="file"
                  className="flex-1 border border-gray-200 rounded px-2 py-1 mr-2
                            focus:outline-none focus:border-[#4E99AD]/20 focus:ring-2 focus:ring-[#4E99AD]"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) handleDocumentFile(idx, file);
                  }}
                />
              ) : (
                <div className="flex items-center flex-1 gap-2">

                  <span className="text-xs text-gray-500 truncate max-w-xs">
                    {doc.document_filename}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setPreviewSrc(doc.document_url || null);
                      setPreviewOpen(true);
                    }}
                    className="p-1 text-[#4E99AD] hover:bg-gray-100 rounded"
                  >
                    <FiEye size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={() => removeDocumentRow(idx)}
                    className="p-1 text-red-500 hover:bg-red-50 rounded ml-2"
                  >
                    <FiX size={20} />
                  </button>

                </div>
              )}

            </div>
          ))}

        </div>

      </div>

    </div>
      
      <Modal 
        open={siblingModalOpen} 
        onClose={() => setSiblingModalOpen(false)} 
        title={t("studentInformation.studentAdmission.AddSibling")}
        width="max-w-md"
      >
        <Stack gap={3}>
          <FormInput
            label={t("studentInformation.studentAdmission.Class")}
            type="select"
            value={siblingClass}
            onChange={(value) => {
              setSiblingClass(value as string);
              setSiblingSection(""); // Clear section when class changes
              setSiblingStudent(""); // Clear student when class changes
            }}
            options={classList.map(cls => ({ value: cls.id, label: cls.name }))}
            placeholder={t("studentInformation.studentAdmission.SelectClass")}
            required
          />
          
          <FormInput
            label={t("studentInformation.studentAdmission.Section")}
            type="select"
            value={siblingSection}
            onChange={(value) => {
              setSiblingSection(value as string);
              setSiblingStudent(""); // Clear student when section changes
            }}
            options={filteredSiblingSections.map(sec => ({ value: sec.id, label: sec.name }))}
            placeholder={t("studentInformation.studentAdmission.SelectSection")}
            required
          />
          
          <FormInput
            label={t("studentInformation.studentAdmission.Student")}
            type="select"
            value={siblingStudent}
            onChange={(value) => setSiblingStudent(value as string)}
            options={siblingStudents.map(stu => ({ value: stu.id, label: stu.first_name }))}
            placeholder={t("studentInformation.studentAdmission.SelectStudent")}
            required
          />

          <Stack direction="row" justifyContent="flex-end" gap={2}>
            <button
              type="button"
              onClick={() => setSiblingModalOpen(false)}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 font-medium"
            >
              {t("studentInformation.studentAdmission.Cancel")}
            </button>
            {siblingClass && siblingSection && siblingStudent && (
              <button
                type="button"
                className="px-4 py-2 bg-[#4E99AD] text-white font-semibold rounded-md hover:bg-[#4E99AD] hover:opacity-90 transition-colors"
                onClick={() => {
                  const stu = siblingStudents.find(s => String(s.id) === String(siblingStudent));
                  if (stu) {
                    setSelectedSiblingIds(prev =>
                      prev.includes(stu.id)
                        ? prev
                        : [...prev, stu.id]
                    );
                    setSiblingList(prev =>
                      prev.some(sib => sib.id === stu.id)
                        ? prev
                        : [...prev, { ...stu, class: siblingClass, section: siblingSection }]
                    );
                  }
                  setSiblingModalOpen(false);
                  setSiblingClass("");
                  setSiblingSection("");
                  setSiblingStudent("");
                }}
              >
                {t("studentInformation.studentAdmission.Add Sibling")}
              </button>
            )}
          </Stack>
        </Stack>
      </Modal>

      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title={t("studentInformation.studentAdmission.DocumentPreview")} width="max-w-4xl">
        {previewSrc ? (
          (() => {
            const isPdf = previewSrc.toLowerCase().endsWith('.pdf') || previewSrc.startsWith('data:application/pdf');
            if (isPdf) {
              return (
                <object
                  data={previewSrc}
                  type="application/pdf"
                  width="100%"
                  height="60vh"
                >
                  <p>
                    {t("studentInformation.studentAdmission.PDFpreviewisnotsupportedinthisbrowser.")}{' '}
                    <a href={previewSrc} target="_blank" rel="noopener noreferrer">
                      {t("studentInformation.studentAdmission.Download PDF")}
                    </a>
                  </p>
                </object>
              );
            } else {
              return (
                <img
                  src={previewSrc}
                  alt="Document Preview"
                  style={{ maxWidth: '100%', maxHeight: '60vh', objectFit: 'contain' }}
                />
              );
            }
          })()
        ) : (
          <p>{t("studentInformation.studentAdmission.Nopreviewavailable")}</p>
        )}
      </Modal>
      {mode === "edit" && (
        <ConfirmModal
          isOpen={saveModalOpen}
          onClose={handleSaveCancel}
          onConfirm={handleSaveConfirm}
          title={t("studentInformation.studentAdmission.Are you sure?")}
          message={t("studentInformation.studentAdmission.This action will update the student details. Do you want to proceed?")}
          confirmLabel={t("studentInformation.studentAdmission.Yes, update it")}
          cancelLabel={t("studentInformation.studentAdmission.Cancel")}
          type="save"
        />
      )}
      <div className="flex w-full justify-between gap-4 mt-8">
        {mode === "edit" && (
          <Button
            type="button"
            color="primary"
            onClick={() => router.back()}
            className="px-8 py-3 rounded-full font-semibold shadow flex items-center gap-2 transition-all bg-[#4E99AD] text-white hover:bg-[#4E99AD] hover:opacity-90
            "
          >
            {t("studentInformation.studentAdmission.Back")}
          </Button>
        )}

        {isDirty && (
          <Button type="button" color="secondary" onClick={handleCancel} className="px-6 py-3 rounded-full rounded border border-[#4E99AD]/20 bg-gray-500 text-gray-600 hover:bg-gray-400 shadow-none">
            {t("studentInformation.studentAdmission.Cancel")}
          </Button>
        )}
        <Tooltip 
            title={!isFormValid() ? t("studentInformation.studentAdmission.PleaseFillAllRequiredFieldsFirst") : ""} 
          arrow
          placement="top"
        >
          <span>
            <Button 
              type="submit" 
              color="primary" 
              loading={loading} 
              disabled={!isFormValid()}
              className={`px-8 py-3 rounded-full font-semibold shadow flex items-center gap-2 transition-all ${
                !isFormValid() 
                  ? 'bg-gray-400 text-gray-200 cursor-not-allowed hover:bg-gray-400' 
                  : 'bg-[#4E99AD] text-white hover:bg-[#4E99AD] hover:opacity-90'
              }`}
            >
              {t("studentInformation.studentAdmission.Save")}
            </Button>
          </span>
        </Tooltip>
      </div>
    </form>
  );
};

export default StudentForm;