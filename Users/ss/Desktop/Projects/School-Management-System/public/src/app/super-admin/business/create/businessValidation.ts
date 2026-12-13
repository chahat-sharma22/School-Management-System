import * as yup from "yup";

export enum InstitutionType {
  SCHOOL = "SCHOOL",
  COLLEGE = "COLLEGE",
  UNIVERSITY = "UNIVERSITY"
}

export const businessValidationSchema = yup.object().shape({
  name: yup.string().required("Business name is required"),
  institution_type: yup.string().required("Institution type is required"),
  institution_code: yup.string().required("Institution code is required"),
  registration_number: yup.string().required("Registration number is required"),
  email: yup.string().email("Invalid email").required("Email is required"),
  phone: yup
    .string()
    .matches(/^[0-9+\-() ]*$/, "Invalid phone number")
    .required("contact number is required"),
    alternate_phone: yup
    .string()
    .matches(/^[0-9+\-() ]*$/, "Invalid phone number")
    .required("Alternate contact is required"),  
  website: yup.string().default('').nullable().test('is-url-or-empty', 'Invalid URL', value => !value || value === '' || yup.string().url().isValidSync(value)),
  address: yup.string().required("Address is required"),
  city: yup.string().required("City is required"),
  province: yup.string().required("Province is required"),
  postal_code: yup.string().required("Postal code is required"),
  municipality: yup.string().required("Municipality is required"),
});

export type BusinessFormValues = yup.InferType<typeof businessValidationSchema>;
