import React, { useState, useEffect } from 'react';
import { fetchStaffs } from '../../services/fetchHomepage';

interface StaffMember {
  id: string;
  name: string;
  position: string;
  image: string;
}

interface StaffSectionProps {
  title?: string;
  subtitle?: string;
}

const defaultImages = [
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&h=400&fit=crop',
  'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&h=400&fit=crop'
];

const StaffSection: React.FC<StaffSectionProps> = ({
  title = 'OUR EXPERIENCED STAFFS',
  subtitle = 'Considering desire as primary motivation for the generation of narratives is a useful concept.'
}) => {
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const loadStaff = async () => {
      try {
        setLoading(true);
        const response = await fetchStaffs();
        const mappedStaff: StaffMember[] = response
          .filter((item: any) => item["designation."]?.name === "Teacher").filter((exp: any) => exp.work_experience && exp.work_experience >= 2)
          .map((item: any, index: number) => ({
            id: item.id.toString(),
            name: item.first_name || 'Unknown',
            position: item["designation."]?.name,
            image: defaultImages[index % defaultImages.length]
          }));
        setStaffMembers(mappedStaff);
      } catch (error) {
        console.error('Error fetching staff:', error);
        setStaffMembers([]);
      } finally {
        setLoading(false);
      }
    };

    loadStaff();
  }, []);

  if (loading) {
    return (
      <div className="w-full py-16 px-4 bg-white">
        <div className="max-w-7xl mx-auto flex items-center justify-center h-64">
          <div className="text-center">Loading staff members...</div>
        </div>
      </div>
    );
  }

  if (staffMembers.length === 0) {
    return (
      <div className="w-full py-16 px-4 bg-white">
        <div className="max-w-7xl mx-auto flex items-center justify-center h-64">
          <div className="text-center">No staff members available</div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full py-16 px-4 bg-white">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            {title}
          </h2>
          <p className="text-gray-600 text-lg max-w-3xl mx-auto">
            {subtitle}
          </p>
        </div>

        {/* Staff Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {staffMembers.map((member) => (
            <div
              key={member.id}
              className="flex flex-col items-center text-center group"
            >
              {/* Circular Image */}
              <div className="relative w-64 h-64 mb-6 overflow-hidden rounded-full shadow-lg group-hover:shadow-xl transition-shadow">
                <img
                  src={member.image}
                  alt={member.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                />
              </div>

              {/* Name and Position */}
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {member.name}
              </h3>
              <p className="text-gray-600">
                {member.position}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StaffSection;