import React, { useState } from 'react';
import { MapPin, Phone, Clock } from 'lucide-react';

interface ContactInfo {
  id: string;
  icon: React.ReactNode;
  title: string;
  details: string[];
}

interface ContactFormSectionProps {
  title?: string;
  onSubmit?: (data: FormData) => void;
  contactInfo?: ContactInfo[];
}

interface FormData {
  name: string;
  email: string;
  subject: string;
  description: string;
}

const defaultContactInfo: ContactInfo[] = [
  {
    id: '1',
    icon: <MapPin className="w-10 h-10" />,
    title: 'OUR LOCATION',
    details: ['350 Fifth Avenue, 34th floor New York NY 10118-3299 USA']
  },
  {
    id: '2',
    icon: <Phone className="w-10 h-10" />,
    title: 'CALL US',
    details: ['E-mail : info@abcschool.com', 'Mobile : +91-9009987654']
  },
  {
    id: '3',
    icon: <Clock className="w-10 h-10" />,
    title: 'WORKING HOURS',
    details: ['Mon-Fri : 9 am to 5 pm', 'Sat : 9 am to 3 pm']
  }
];

const ContactFormSection: React.FC<ContactFormSectionProps> = ({
  title = 'Send In Your Query',
  onSubmit,
  contactInfo = defaultContactInfo
}) => {
  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    subject: '',
    description: ''
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = () => {
    if (onSubmit) {
      onSubmit(formData);
    } else {
      console.log('Form submitted:', formData);
      alert('Query submitted successfully!');
    }
    setFormData({
      name: '',
      email: '',
      subject: '',
      description: ''
    });
  };

  return (
    <div className="w-full py-16 px-4 bg-white">
      <div className="max-w-6xl mx-auto">
        <div className="mb-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">
            {title}
          </h2>

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <label className="w-24 text-right text-gray-700 text-sm">
                Name
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter Your Name"
                className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="flex items-center gap-3">
              <label className="w-24 text-right text-gray-700 text-sm">
                Email
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter Your Email"
                className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="flex items-center gap-3">
              <label className="w-24 text-right text-gray-700 text-sm">
                Subject
              </label>
              <input
                type="text"
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                placeholder="Enter Subject"
                className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="flex items-start gap-3">
              <label className="w-24 text-right text-gray-700 text-sm pt-2">
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Enter Description"
                rows={4}
                className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent resize-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                onClick={handleSubmit}
                className="px-6 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded transition-colors duration-300"
              >
                Submit
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {contactInfo.map((info) => (
            <div
              key={info.id}
              className="bg-gray-100 rounded-lg p-6 text-center hover:bg-gray-200 transition-colors duration-300"
            >
              <div className="flex justify-center mb-4 text-gray-800">
                <div className="w-10 h-10">{info.icon}</div>
              </div>
              <h3 className="text-base font-bold text-gray-900 mb-3">
                {info.title}
              </h3>
              <div className="space-y-1">
                {info.details.map((detail, index) => (
                  <p key={index} className="text-gray-700 text-xs">
                    {detail}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ContactFormSection;