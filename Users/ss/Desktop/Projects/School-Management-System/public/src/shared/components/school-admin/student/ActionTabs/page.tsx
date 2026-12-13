'use client';

import React, { useState } from 'react';
import { FaThumbsDown, FaThumbsUp } from 'react-icons/fa';
import { RiEdit2Fill, RiPrinterFill, RiMoneyDollarCircleFill } from "react-icons/ri";
import { useTranslation } from "react-i18next";


interface ActionTabsProps {
  onPrint?: () => void;
  onEdit?: () => void;
  onDollar?: () => void;
  onKey?: () => void;
  onDisable?: () => void;
  onEnable?: () => void;
  onSendStudentPassword?: () => void;
  onSendParentPassword?: () => void;
  isActive?: boolean;
}

const ActionTabs: React.FC<ActionTabsProps> = ({
  onPrint,
  onEdit,
  onDollar,
  onKey,
  onDisable,
  onEnable,
  onSendStudentPassword,
  onSendParentPassword,
  isActive = true,
}) => {
  const { t } = useTranslation();
  const [showMenu, setShowMenu] = useState(false);

  const handleMenuClick = () => {
    setShowMenu(!showMenu);
  };
  const user_type = localStorage.getItem('productRole') || "";

  const handleOptionClick = (handler?: () => void) => {
    if (handler) {
      handler();
    }
    setShowMenu(false);
  };

  return (
    <div className="relative flex items-center justify-center bg-white border border-gray-200 rounded-md shadow-sm h-10 px-2 py-1 space-x-8 w-full mt-2">
      <button
        onClick={onPrint}
        className="flex items-center justify-center w-8 h-8 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
        title={t("studentInformation.studentDetails.Print")}
      >
        <RiPrinterFill size={18} />
      </button>

      {!["Receptionist"].includes(user_type) && isActive && (
        <button
          onClick={onEdit}
          className="flex items-center justify-center w-8 h-8 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          title={t("studentInformation.studentDetails.Edit")}
        >
          <RiEdit2Fill size={18} />
        </button>
      )}


      {isActive && (
        <button
          onClick={onDollar}
          className="flex items-center justify-center w-8 h-8 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          title={t("studentInformation.studentDetails.Collect Fees")}
        >
          <RiMoneyDollarCircleFill size={18} />
        </button>
      )}

      {/* {isActive && (
        <button
          onClick={onKey}
          className="flex items-center justify-center w-8 h-8 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          title="Login details"
        >
          <FaKey size={14} />
        </button>
      )} */}

      {!["Receptionist"].includes(user_type) && isActive && (
        <button
          onClick={onDisable}
          className="flex items-center justify-center w-8 h-8 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          title={t("studentInformation.studentDetails.Disable")}
        >
          <FaThumbsDown size={14} />
        </button>
      )}

      {!isActive && (
        <button
          onClick={onEnable}
          className="flex items-center justify-center w-8 h-8 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          title={t("studentInformation.studentDetails.Enable")}
        >
          <FaThumbsUp size={14} />
        </button>
      )}

      {/* {isActive && (
        <button
          onClick={handleMenuClick}
          className="flex items-center justify-center w-8 h-8 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
          title=""
        >
          <FaEllipsisV size={14} />
        </button>
      )} */}

      {/* {isActive && showMenu && (
        <div className="absolute right-0 mt-35 w-48 bg-white border border-gray-200 rounded-md shadow-lg z-10">
          <button
            onClick={() => handleOptionClick(onSendStudentPassword)}
            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-t-md"
          >
            Send Student Password
          </button>
          <button
            onClick={() => handleOptionClick(onSendParentPassword)}
            className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-b-md"
          >
            Send Parent Password
          </button>
        </div>
      )} */}
    </div>
  );
};

export default ActionTabs;