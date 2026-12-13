import React from "react";
import toast from "react-hot-toast";

import { AiOutlineInfoCircle, AiOutlineCheckCircle, AiOutlineWarning } from "react-icons/ai";
import { MdErrorOutline } from "react-icons/md";

import styled from "styled-components";

export type ToastType = "info" | "success" | "warning" | "error";

export const showToast = (type: ToastType, message: string): void => {
  toast.custom(({ id: toastId }) => <Toast type={type} message={message} onClose={() => toast.dismiss(toastId)} />);
};

const colorMap: Record<
  ToastType,
  {
    bg: string;
    color: string;
    icon: React.ReactNode;
    iconBg: string;
    iconColor: string;
    wave: string;
    textColor: string;
    subTextColor: string;
  }
> = {
  info: {
    bg: "#fff",
    color: "#2563eb",
    icon: <AiOutlineInfoCircle size={17} />, // blue
    iconBg: "#2563eb48",
    iconColor: "#2563eb",
    wave: "#2563eb3a",
    textColor: "#2563eb",
    subTextColor: "#555"
  },
  success: {
    bg: "#fff",
    color: "#16a34a",
    icon: <AiOutlineCheckCircle size={17} />, // green
    iconBg: "#16a34a48",
    iconColor: "#16a34a",
    wave: "#16a34a3a",
    textColor: "#16a34a",
    subTextColor: "#555"
  },
  warning: {
    bg: "#fff",
    color: "#db970e",
    icon: <AiOutlineWarning size={17} />, // yellow
    iconBg: "#ffa30d48",
    iconColor: "#db970e",
    wave: "#ffa30d3a",
    textColor: "#db970e",
    subTextColor: "#555"
  },
  error: {
    bg: "#fff",
    color: "#dc2626",
    icon: <MdErrorOutline size={17} />, // red
    iconBg: "#dc262648",
    iconColor: "#dc2626",
    wave: "#dc26263a",
    textColor: "#dc2626",
    subTextColor: "#555"
  }
};

interface ToastProps {
  type?: ToastType;
  message: string;
  subText?: string;
  icon?: React.ReactNode;
  onClose?: () => void;
}

const Toast: React.FC<ToastProps> = ({ type = "info", message, subText, icon }) => {
  const { bg, icon: defaultIcon, iconBg, iconColor, wave, textColor, subTextColor } = colorMap[type];
  return (
    <StyledWrapper bg={bg}>
      <svg className="wave" viewBox="0 0 1440 320" xmlns="http://www.w3.org/2000/svg">
        <path
          // eslint-disable-next-line max-len
          d="M0,256L11.4,240C22.9,224,46,192,69,192C91.4,192,114,224,137,234.7C160,245,183,235,206,213.3C228.6,192,251,160,274,149.3C297.1,139,320,149,343,181.3C365.7,213,389,267,411,282.7C434.3,299,457,277,480,250.7C502.9,224,526,192,549,181.3C571.4,171,594,181,617,208C640,235,663,277,686,256C708.6,235,731,149,754,122.7C777.1,96,800,128,823,165.3C845.7,203,869,245,891,224C914.3,203,937,117,960,112C982.9,107,1006,181,1029,197.3C1051.4,213,1074,171,1097,144C1120,117,1143,107,1166,133.3C1188.6,160,1211,224,1234,218.7C1257.1,213,1280,139,1303,133.3C1325.7,128,1349,192,1371,192C1394.3,192,1417,128,1429,96L1440,64L1440,320L1428.6,320C1417.1,320,1394,320,1371,320C1348.6,320,1326,320,1303,320C1280,320,1257,320,1234,320C1211.4,320,1189,320,1166,320C1142.9,320,1120,320,1097,320C1074.3,320,1051,320,1029,320C1005.7,320,983,320,960,320C937.1,320,914,320,891,320C868.6,320,846,320,823,320C800,320,777,320,754,320C731.4,320,709,320,686,320C662.9,320,640,320,617,320C594.3,320,571,320,549,320C525.7,320,503,320,480,320C457.1,320,434,320,411,320C388.6,320,366,320,343,320C320,320,297,320,274,320C251.4,320,229,320,206,320C182.9,320,160,320,137,320C114.3,320,91,320,69,320C45.7,320,23,320,11,320L0,320Z"
          fill={wave}
          fillOpacity={1}
        />
      </svg>
      <div className="icon-container rounded-full p-2" style={{ background: iconBg }}>
        {icon ||
          React.cloneElement(defaultIcon as React.ReactElement, {
            color: iconColor
          })}
      </div>
      <div className="message-text-container">
        <p className="message-text whitespace-pre-line" style={{ color: textColor }}>
          {message}
        </p>
        {subText && (
          <p className="sub-text" style={{ color: subTextColor }}>
            {subText}
          </p>
        )}
      </div>
      {/* {onClose && (
        <button onClick={onClose} aria-label="Close">
          <AiOutlineCloseCircle size={22} />
        </button>
      )} */}
    </StyledWrapper>
  );
};

const StyledWrapper = styled.div<{ bg: string }>`
  min-width: 300px;
  max-width: 600px;
  width: fit-content;
  height: 80px;
  border-radius: 8px;
  box-sizing: border-box;
  padding: 4px 15px;
  background-color: ${({ bg }): string => bg};
  box-shadow: rgba(149, 157, 165, 0.2) 0px 8px 28px;
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: space-around;
  gap: 15px;
  .wave {
    position: absolute;
    transform: rotate(90deg);
    left: -31px;
    top: 32px;
    width: 80px;
    z-index: 0;
  }
  .icon-container {
    width: 35px;
    height: 35px;
    display: flex;
    justify-content: center;
    align-items: center;
    border-radius: 50%;
    margin-left: 8px;
    z-index: 1;
    flex-shrink: 0;
  }
  .message-text-container {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: flex-start;
    flex-grow: 1;
    z-index: 1;
    min-width: 0;
    overflow: hidden;
  }
  .message-text,
  .sub-text {
    margin: 0;
    cursor: default;
    word-wrap: break-word;
    overflow-wrap: break-word;
    hyphens: auto;
  }
  .message-text {
    font-size: 17px;
    font-weight: 700;
    line-height: 1.3;
    max-width: 100%;
  }
  .sub-text {
    font-size: 14px;
    line-height: 1.2;
    max-width: 100%;
  }
  .cross-icon {
    width: 18px;
    height: 18px;
    color: #555;
    background: none;
    border: none;
    cursor: pointer;
    margin-left: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1;
    flex-shrink: 0;
  }
`;

export default Toast;
