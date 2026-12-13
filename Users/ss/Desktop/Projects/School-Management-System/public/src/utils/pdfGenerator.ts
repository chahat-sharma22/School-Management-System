/* eslint-disable max-len */
// utils/pdfGenerator.ts
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

interface StudentDetails {
  first_name: string;
  last_name: string;
  email: string;
  class_: { name: string };
  section: { name: string };
  gender: string;
  date_of_birth: string | any;
  category: string;
  religion: string;
  caste: string;
  mobile_number: string;
  blood_group: string;
  height: string;
  weight: string;
  admission_no: string;
  roll_number: string;
  father_name: string;
  father_phone: string;
  father_occupation: string;
  mother_name: string;
  mother_phone: string;
  mother_occupation: string;
  guardian_name: string;
  guardian_relation: string;
  guardian_email: string;
  guardian_phone: string;
  guardian_occupation: string;
  guardian_address: string;
  current_address: string;
  permanent_address: string;
  national_id_number: string;
  local_id_number: string;
  student_photo_url?: string;
}

interface WorkExperience {
  institute: string;
  designation: string;
  year: string;
  location: string;
  details: string;
  id?: number;
}

interface Education {
  course: string;
  university: string;
  year: string;
  details: string;
  id?: number;
}

interface TechnicalSkill {
  category: string;
  details: string;
  id?: number;
}

interface Reference {
  name: string;
  relation: string;
  age: string;
  profession: string;
  contact: string;
  id?: number;
}

interface OtherDetails {
  designation: string;
  about: string;
  id?: number;
}

interface StudentResumeData {
  workExperience: WorkExperience[];
  education: Education[];
  technicalSkills: TechnicalSkill[];
  references: Reference[];
  otherDetails: OtherDetails;
}

interface CVSettings {
  last_name?: boolean;
  gender?: boolean;
  date_of_birth?: boolean;
  category?: boolean;
  religion?: boolean;
  caste?: boolean;
  mobile_number?: boolean;
  email?: boolean;
  student_photo?: boolean;
  blood_group?: boolean;
  height?: boolean;
  weight?: boolean;
  father_name?: boolean;
  father_phone?: boolean;
  father_occupation?: boolean;
  father_photo?: boolean;
  mother_name?: boolean;
  mother_phone?: boolean;
  mother_occupation?: boolean;
  mother_photo?: boolean;
  guardian_is?: boolean;
  guardian_name?: boolean;
  guardian_relation?: boolean;
  guardian_email?: boolean;
  guardian_photo?: boolean;
  guardian_phone?: boolean;
  guardian_occupation?: boolean;
  guardian_address?: boolean;
  guardian_address_is_current?: boolean;
  permanent_address_is_current?: boolean;
  national_id_number?: boolean;
  local_id_number?: boolean;
  personal_details?: boolean;
  parent_guardian_detail?: boolean;
  medical_history?: boolean;
  work_experience?: boolean;
  education?: boolean;
  technical_skills?: boolean;
  reference?: boolean;
  other_details?: boolean;
}

export const generateStudentCV = async (
  student: StudentDetails,
  resumeData?: StudentResumeData,
  cvSettings?: CVSettings
): Promise<void> => {
  const formatDateOfBirth = (dob: string | any): string => {
    if (typeof dob === "string") {
      return new Date(dob).toLocaleDateString("en-US", {
        month: "2-digit",
        day: "2-digit",
        year: "numeric"
      });
    } else if (dob && typeof dob === "object") {
      return `${dob.month.toString().padStart(2, "0")}/${dob.day.toString().padStart(2, "0")}/${dob.year}`;
    }
    return "";
  };

  const shouldShowField = (fieldKey: keyof CVSettings): boolean => {
    if (!cvSettings) return true;
    return cvSettings[fieldKey] !== false;
  };

  const cvElement = document.createElement("div");
  cvElement.style.width = "210mm";
  cvElement.style.backgroundColor = "white";
  cvElement.style.fontFamily = "Arial, sans-serif";
  cvElement.style.fontSize = "11px";
  cvElement.style.lineHeight = "1.5";
  cvElement.style.color = "#333";
  cvElement.style.boxSizing = "border-box";

  const fullName = `${student.first_name} ${shouldShowField("last_name") ? student.last_name : ""}`
    .toUpperCase()
    .trim();

  let cvContent = `
    <div class="cv-section" style="padding: 15mm 20mm; page-break-after: avoid;">
      <!-- Header Section with Photo -->
      <div style="display: flex; align-items: flex-start; margin-bottom: 25px; border-bottom: 3px solid #2c3e50; padding-bottom: 20px;">
        <div style="flex: 1; padding-right: 20px;">
          <h1 style="font-size: 32px; font-weight: bold; margin: 0 0 8px 0; color: #2c3e50; letter-spacing: 1px;">${fullName}</h1>
          ${resumeData?.otherDetails?.designation ? `<p style="font-size: 14px; color: #666; margin: 0 0 12px 0; font-style: italic;">${resumeData.otherDetails.designation}</p>` : ""}
          
          <div style="display: grid; grid-template-columns: 1fr; gap: 6px; margin-top: 12px;">
            ${
              shouldShowField("mobile_number") && student.mobile_number
                ? `
              <div style="display: flex; align-items: center;">
                <span style="font-weight: bold; color: #2c3e50; min-width: 80px;">Mobile:</span>
                <span>${student.mobile_number}</span>
              </div>
            `
                : ""
            }
            ${
              shouldShowField("email") && student.email
                ? `
              <div style="display: flex; align-items: center;">
                <span style="font-weight: bold; color: #2c3e50; min-width: 80px;">Email:</span>
                <span style="word-break: break-all;">${student.email}</span>
              </div>
            `
                : ""
            }
            ${
              student.current_address
                ? `
              <div style="display: flex; align-items: center;">
                <span style="font-weight: bold; color: #2c3e50; min-width: 80px;">Address:</span>
                <span>${student.current_address}</span>
              </div>
            `
                : ""
            }
          </div>
        </div>
        
        ${
          shouldShowField("student_photo")
            ? `
          <div style="width: 120px; height: 150px; flex-shrink: 0; border: 3px solid #2c3e50; border-radius: 8px; overflow: hidden; background: #f0f0f0; display: flex; align-items: center; justify-content: center;">
            ${
              student.student_photo_url
                ? `<img src="${student.student_photo_url}" style="width: 100%; height: 100%; object-fit: cover;" alt="Student Photo" />`
                : `<div style="text-align: center; color: #999; font-size: 12px; padding: 10px;">Photo<br/>Area</div>`
            }
          </div>
        `
            : ""
        }
      </div>
    </div>

    <!-- Personal Details Section -->
    ${
      shouldShowField("personal_details")
        ? `
    <div class="cv-section" style="padding: 0 20mm; page-break-inside: avoid;">
      <h2 style="font-size: 18px; font-weight: bold; margin: 0 0 12px 0; color: #2c3e50; border-bottom: 2px solid #2c3e50; padding-bottom: 6px;">
        Personal Details
      </h2>
      <div style="background: #f8f9fa; padding: 15px; border-radius: 6px; margin-bottom: 20px;">
        <table style="width: 100%; border-collapse: collapse;">
          ${
            shouldShowField("date_of_birth") && student.date_of_birth
              ? `
          <tr>
            <td style="width: 30%; padding: 6px 0; font-weight: bold; color: #2c3e50;">Date of Birth</td>
            <td style="width: 70%; padding: 6px 0;">${formatDateOfBirth(student.date_of_birth)}</td>
          </tr>
          `
              : ""
          }
          ${
            shouldShowField("gender") && student.gender
              ? `
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #2c3e50;">Gender</td>
            <td style="padding: 6px 0;">${student.gender}</td>
          </tr>
          `
              : ""
          }
          ${
            shouldShowField("blood_group") && student.blood_group
              ? `
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #2c3e50;">Blood Group</td>
            <td style="padding: 6px 0;">${student.blood_group}</td>
          </tr>
          `
              : ""
          }
          ${
            shouldShowField("category") && student.category
              ? `
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #2c3e50;">Category</td>
            <td style="padding: 6px 0;">${student.category}</td>
          </tr>
          `
              : ""
          }
          ${
            shouldShowField("religion") && student.religion
              ? `
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #2c3e50;">Religion</td>
            <td style="padding: 6px 0;">${student.religion}</td>
          </tr>
          `
              : ""
          }
          ${
            shouldShowField("caste") && student.caste
              ? `
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #2c3e50;">Caste</td>
            <td style="padding: 6px 0;">${student.caste}</td>
          </tr>
          `
              : ""
          }
          ${
            shouldShowField("height") && student.height
              ? `
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #2c3e50;">Height</td>
            <td style="padding: 6px 0;">${student.height}</td>
          </tr>
          `
              : ""
          }
          ${
            shouldShowField("weight") && student.weight
              ? `
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #2c3e50;">Weight</td>
            <td style="padding: 6px 0;">${student.weight}</td>
          </tr>
          `
              : ""
          }
          ${
            shouldShowField("national_id_number") && student.national_id_number
              ? `
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #2c3e50;">National ID</td>
            <td style="padding: 6px 0;">${student.national_id_number}</td>
          </tr>
          `
              : ""
          }
          ${
            student.permanent_address
              ? `
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #2c3e50; vertical-align: top;">Permanent Address</td>
            <td style="padding: 6px 0;">${student.permanent_address}</td>
          </tr>
          `
              : ""
          }
        </table>
      </div>
    </div>
    `
        : ""
    }

    <!-- Academic Information -->
    <div class="cv-section" style="padding: 0 20mm; page-break-inside: avoid;">
      <h2 style="font-size: 18px; font-weight: bold; margin: 0 0 12px 0; color: #2c3e50; border-bottom: 2px solid #2c3e50; padding-bottom: 6px;">
        Academic Information
      </h2>
      <div style="background: #f8f9fa; padding: 15px; border-radius: 6px; margin-bottom: 20px;">
        <table style="width: 100%; border-collapse: collapse;">
          ${student.admission_no ? `
          <tr>
            <td style="width: 30%; padding: 6px 0; font-weight: bold; color: #2c3e50;">Admission Number</td>
            <td style="width: 70%; padding: 6px 0;">${student.admission_no}</td>
          </tr>` : ""}
          ${student.roll_number ? `
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #2c3e50;">Roll Number</td>
            <td style="padding: 6px 0;">${student.roll_number}</td>
          </tr>` : ""}
          ${student.class_?.name ? `
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #2c3e50;">Class</td>
            <td style="padding: 6px 0;">${student.class_?.name}</td>
          </tr>` : ""}
          ${student.section?.name ? `
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #2c3e50;">Section</td>
            <td style="padding: 6px 0;">${student.section?.name}</td>
          </tr>` : ""}
        </table>
      </div>
    </div>

    <!-- Parent/Guardian Details -->
    ${
      shouldShowField("parent_guardian_detail")
        ? `
    <div class="cv-section" style="padding: 0 20mm; page-break-inside: avoid;">
      <h2 style="font-size: 18px; font-weight: bold; margin: 0 0 12px 0; color: #2c3e50; border-bottom: 2px solid #2c3e50; padding-bottom: 6px;">
        Parent/Guardian Details
      </h2>
      <table style="width: 100%; border-collapse: collapse; border: 1px solid #ddd; margin-bottom: 20px;">
        <tr style="background: #2c3e50; color: white;">
          <th style="padding: 10px; border: 1px solid #ddd; font-weight: bold; text-align: left;">Detail</th>
          <th style="padding: 10px; border: 1px solid #ddd; font-weight: bold; text-align: left;">Father</th>
          <th style="padding: 10px; border: 1px solid #ddd; font-weight: bold; text-align: left;">Mother</th>
        </tr>
        ${
          (shouldShowField("father_name") || shouldShowField("mother_name")) && (student.father_name || student.mother_name)
            ? `
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold; background: #f5f5f5;">Name</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${student.father_name || ""}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${student.mother_name || ""}</td>
        </tr>
        `
            : ""
        }
        ${
          (shouldShowField("father_phone") || shouldShowField("mother_phone")) && (student.father_phone || student.mother_phone)
            ? `
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold; background: #f5f5f5;">Phone</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${student.father_phone || ""}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${student.mother_phone || ""}</td>
        </tr>
        `
            : ""
        }
        ${
          (shouldShowField("father_occupation") || shouldShowField("mother_occupation")) && (student.father_occupation || student.mother_occupation)
            ? `
        <tr>
          <td style="padding: 10px; border: 1px solid #ddd; font-weight: bold; background: #f5f5f5;">Occupation</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${student.father_occupation || ""}</td>
          <td style="padding: 10px; border: 1px solid #ddd;">${student.mother_occupation || ""}</td>
        </tr>
        `
            : ""
        }
      </table>
      
      ${
        shouldShowField("guardian_name") && (student.guardian_name || student.guardian_relation || student.guardian_phone || student.guardian_email || student.guardian_occupation || student.guardian_address)
          ? `
      <div style="background: #f8f9fa; padding: 15px; border-radius: 6px; margin-bottom: 20px;">
        <h3 style="font-size: 14px; font-weight: bold; margin: 0 0 10px 0; color: #2c3e50;">Guardian Information</h3>
        <table style="width: 100%; border-collapse: collapse;">
          ${student.guardian_name ? `
          <tr>
            <td style="width: 30%; padding: 6px 0; font-weight: bold; color: #2c3e50;">Guardian Name</td>
            <td style="width: 70%; padding: 6px 0;">${student.guardian_name}</td>
          </tr>` : ""}
          ${
            shouldShowField("guardian_relation") && student.guardian_relation
              ? `
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #2c3e50;">Relation</td>
            <td style="padding: 6px 0;">${student.guardian_relation}</td>
          </tr>
          `
              : ""
          }
          ${
            shouldShowField("guardian_phone") && student.guardian_phone
              ? `
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #2c3e50;">Phone</td>
            <td style="padding: 6px 0;">${student.guardian_phone}</td>
          </tr>
          `
              : ""
          }
          ${
            shouldShowField("guardian_email") && student.guardian_email
              ? `
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #2c3e50;">Email</td>
            <td style="padding: 6px 0;">${student.guardian_email}</td>
          </tr>
          `
              : ""
          }
          ${
            shouldShowField("guardian_occupation") && student.guardian_occupation
              ? `
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #2c3e50;">Occupation</td>
            <td style="padding: 6px 0;">${student.guardian_occupation}</td>
          </tr>
          `
              : ""
          }
          ${
            shouldShowField("guardian_address") && student.guardian_address
              ? `
          <tr>
            <td style="padding: 6px 0; font-weight: bold; color: #2c3e50; vertical-align: top;">Address</td>
            <td style="padding: 6px 0;">${student.guardian_address}</td>
          </tr>
          `
              : ""
          }
        </table>
      </div>
      `
          : ""
      }
    </div>
    `
        : ""
    }
  `;

  // Education Section
  if (resumeData && shouldShowField("education") && resumeData.education?.length > 0) {
    cvContent += `
      <div class="cv-section" style="padding: 0 20mm; page-break-inside: avoid; margin-top: 5px;">
        <h2 style="font-size: 18px; font-weight: bold; margin: 0 0 12px 0; color: #2c3e50; border-bottom: 2px solid #2c3e50; padding-bottom: 6px;">
          Education & Qualifications
        </h2>
    `;
    resumeData.education.forEach((edu) => {
      const eduParts: string[] = [];
      if (edu.university) {
        eduParts.push(`<strong>University:</strong> ${edu.university}`);
      }
      if (edu.year) {
        eduParts.push(`<strong>Year:</strong> ${edu.year}`);
      }
      cvContent += `
        <div style="background: #f8f9fa; padding: 15px; border-radius: 6px; margin-bottom: 15px; border-left: 4px solid #2c3e50;">
          <h3 style="font-size: 15px; font-weight: bold; margin: 0 0 8px 0; color: #2c3e50;">${edu.course || "Course"}</h3>
          ${eduParts.length ? `<p style=\"margin: 0 0 5px 0; color: #666;\">${eduParts.join(" | ")}</p>` : ""}
          ${edu.details ? `<p style=\"margin: 8px 0 0 0; line-height: 1.6;\">${edu.details}</p>` : ""}
        </div>
      `;
    });
    cvContent += `</div>`;
  }

  // Work Experience Section
  if (resumeData && shouldShowField("work_experience") && resumeData.workExperience?.length > 0) {
    cvContent += `
      <div class="cv-section" style="padding: 0 20mm; page-break-inside: avoid; margin-top: 5px;">
        <h2 style="font-size: 18px; font-weight: bold; margin: 0 0 12px 0; color: #2c3e50; border-bottom: 2px solid #2c3e50; padding-bottom: 6px;">
          Work Experience
        </h2>
    `;
    resumeData.workExperience.forEach((work) => {
      cvContent += `
        <div style="background: #f8f9fa; padding: 15px; border-radius: 6px; margin-bottom: 15px; border-left: 4px solid #2c3e50;">
          <h3 style="font-size: 15px; font-weight: bold; margin: 0 0 8px 0; color: #2c3e50;">${work.designation || "Position"}</h3>
          <p style="margin: 0 0 5px 0; color: #666;"><strong>${work.institute || "Organization"}</strong> | ${work.location || ""} | ${work.year || ""}</p>
          ${work.details ? `<p style="margin: 8px 0 0 0; line-height: 1.6;">${work.details}</p>` : ""}
        </div>
      `;
    });
    cvContent += `</div>`;
  }

  // Technical Skills Section
  if (resumeData && shouldShowField("technical_skills") && resumeData.technicalSkills?.length > 0) {
    cvContent += `
      <div class="cv-section" style="padding: 0 20mm; page-break-inside: avoid; margin-top: 5px;">
        <h2 style="font-size: 18px; font-weight: bold; margin: 0 0 12px 0; color: #2c3e50; border-bottom: 2px solid #2c3e50; padding-bottom: 6px;">
          Technical Skills
        </h2>
        <div style="background: #f8f9fa; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
    `;
    resumeData.technicalSkills.forEach((skill) => {
      if (!skill.details) return;
      cvContent += `
        <div style="margin-bottom: 12px;">
          <strong style="color: #2c3e50;">${skill.category || "Skill"}:</strong>
          <span style="margin-left: 8px;">${skill.details}</span>
        </div>
      `;
    });
    cvContent += `</div></div>`;
  }

  // References Section
  if (resumeData && shouldShowField("reference") && resumeData.references?.length > 0) {
    cvContent += `
      <div class="cv-section" style="padding: 0 20mm; page-break-inside: avoid; margin-top: 5px;">
        <h2 style="font-size: 18px; font-weight: bold; margin: 0 0 12px 0; color: #2c3e50; border-bottom: 2px solid #2c3e50; padding-bottom: 6px;">
          References
        </h2>
    `;
    resumeData.references.forEach((ref) => {
      const lines: string[] = [];
      if (ref.relation) lines.push(`<strong>Relation:</strong> ${ref.relation}`);
      if (ref.age) lines.push(`<strong>Age:</strong> ${ref.age}`);
      if (ref.profession) lines.push(`<strong>Profession:</strong> ${ref.profession}`);
      if (ref.contact) lines.push(`<strong>Contact:</strong> ${ref.contact}`);
      cvContent += `
        <div style="background: #f8f9fa; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
          <h3 style="font-size: 15px; font-weight: bold; margin: 0 0 8px 0; color: #2c3e50;">${ref.name || "Reference"}</h3>
          ${lines.length ? `<p style=\"margin: 0; line-height: 1.8;\">${lines.join(" | ")}</p>` : ""}
        </div>
      `;
    });
    cvContent += `</div>`;
  }

  // Other Details Section
  if (resumeData && shouldShowField("other_details") && resumeData.otherDetails?.about) {
    cvContent += `
      <div class="cv-section" style="padding: 0 20mm; page-break-inside: avoid; margin-top: 5px;">
        <h2 style="font-size: 18px; font-weight: bold; margin: 0 0 12px 0; color: #2c3e50; border-bottom: 2px solid #2c3e50; padding-bottom: 6px;">
          Additional Information
        </h2>
        <div style="background: #f8f9fa; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
          <p style="margin: 0; line-height: 1.6;">${resumeData.otherDetails.about}</p>
        </div>
      </div>
    `;
  }

  // Footer
  cvContent += `
    <div class="cv-section" style="padding: 20px 20mm; margin-top: 30px; text-align: center; font-size: 10px; color: #999; border-top: 1px solid #ddd;">
      <p style="margin: 0;">Generated on ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
    </div>
  `;

  cvElement.innerHTML = cvContent;
  document.body.appendChild(cvElement);

  try {
    const pdf = new jsPDF("p", "mm", "a4");
    const pdfWidth = 210;
    const pdfHeight = 297;
    const sections = Array.from(cvElement.querySelectorAll(".cv-section")) as HTMLElement[];

    let currentY = 0; // in mm

    for (let index = 0; index < sections.length; index++) {
      const section = sections[index];
      const canvas = await html2canvas(section, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
        windowWidth: 794,
        windowHeight: 1123
      });

      const mmPerPixel = pdfWidth / canvas.width; // scale factor from px to mm at pdf width
      const sectionHeightMm = canvas.height * mmPerPixel;

      // If section fits in remaining space on current page, place it directly
      if (sectionHeightMm <= (pdfHeight - currentY)) {
        const imgData = canvas.toDataURL("image/png");
        pdf.addImage(imgData, "PNG", 0, currentY, pdfWidth, sectionHeightMm);
        currentY += sectionHeightMm;
        continue;
      }

      // If section is shorter than a full page but doesn't fit the remainder, start a new page
      if (sectionHeightMm <= pdfHeight) {
        // move to new page if not at top
        if (currentY > 0) {
          pdf.addPage();
          currentY = 0;
        }
        const imgData = canvas.toDataURL("image/png");
        pdf.addImage(imgData, "PNG", 0, currentY, pdfWidth, sectionHeightMm);
        currentY += sectionHeightMm;
        // if we exactly filled the page, next content should start on a new page
        if (currentY >= pdfHeight - 0.1) {
          pdf.addPage();
          currentY = 0;
        }
        continue;
      }

      // Section taller than a page: slice into multiple pieces
      let sourceY = 0; // in px
      while (sourceY < canvas.height) {
        const remainingMm = pdfHeight - currentY;
        // If no space left on this page, add a new one
        if (remainingMm <= 0.1) {
          pdf.addPage();
          currentY = 0;
        }

        const slicePxHeight = Math.min(
          Math.floor(remainingMm / mmPerPixel),
          canvas.height - sourceY
        );

        if (slicePxHeight <= 0) {
          // Safety check, ensure progress
          pdf.addPage();
          currentY = 0;
          continue;
        }

        // Create a slice canvas
        const sliceCanvas = document.createElement("canvas");
        sliceCanvas.width = canvas.width;
        sliceCanvas.height = slicePxHeight;
        const ctx = sliceCanvas.getContext("2d");
        if (!ctx) {
          throw new Error("2D context not available for canvas slicing");
        }
        ctx.drawImage(
          canvas,
          0,
          -sourceY
        );

        const sliceImgData = sliceCanvas.toDataURL("image/png");
        const sliceHeightMm = slicePxHeight * mmPerPixel;
        pdf.addImage(sliceImgData, "PNG", 0, currentY, pdfWidth, sliceHeightMm);

        currentY += sliceHeightMm;
        sourceY += slicePxHeight;

        // If page is filled, move to next page for subsequent slices
        if (currentY >= pdfHeight - 0.1 && sourceY < canvas.height) {
          pdf.addPage();
          currentY = 0;
        }
      }
    }

    pdf.save(`${fullName.replace(/\s+/g, "_")}_CV.pdf`);
  } catch (error) {
    console.error("Error generating PDF:", error);
    throw new Error("Failed to generate PDF");
  } finally {
    document.body.removeChild(cvElement);
  }
};
