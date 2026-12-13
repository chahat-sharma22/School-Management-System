import React from 'react';
import Button from './Button';
import Stack from './Stack';
import { FiEdit, FiEye, FiTrash } from 'react-icons/fi';
import { IoChevronDownCircleOutline } from "react-icons/io5";
interface ActionButton {
  label: string;
  onClick: () => void;
  variant?: 'contained' | 'outlined';
  color?: 'primary' | 'secondary' | 'danger' | 'success';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  iconOnly?: boolean;
}

interface ActionButtonsProps {
  actions: ActionButton[];
  direction?: 'row' | 'col';
  gap?: number;
  justify?: 'start' | 'center' | 'end';
  className?: string;
}

const ActionButtons: React.FC<ActionButtonsProps> = ({
  actions,
  direction = 'row',
  gap = 4,
  justify = 'end',
  className,
}) => {
  const getButtonVariant = (action: ActionButton) => {
    if (action.variant) return action.variant;
    
    switch (action.color) {
      case 'danger':
        return 'outlined';
      case 'secondary':
        return 'outlined';
      default:
        return 'contained';
    }
  };

  const getButtonClassName = (action: ActionButton) => {
    const baseClasses = 'flex items-center gap-2';
    
    switch (action.color) {
      case 'danger':
        return `${baseClasses} text-red-600 border-red-600 hover:bg-red-50`;
      case 'success':
        return `${baseClasses} text-green-600 border-green-600 hover:bg-green-50`;
      case 'secondary':
        return `${baseClasses} text-gray-600 border-gray-600 hover:bg-gray-50`;
      default:
        return baseClasses;
    }
  };

  return (
    <Stack 
      direction={direction} 
      gap={gap} 
      className={`justify-${justify} ${className || ''}`}
    >
      {actions.map((action, index) => {
        let icon = action.icon;
        if (!icon && action.iconOnly) {
          switch (action.label.toLowerCase()) {
            case 'edit':
              icon = <FiEdit />;
              break;
            case 'view':
              icon = <FiEye />;
              break;
            case 'delete':
              icon = <FiTrash />;
              break;
            default:
              icon = null;
          }
        }
        return (
          <Button
            key={index}
            variant={getButtonVariant(action)}
            onClick={action.onClick}
            loading={action.loading}
            disabled={action.disabled}
            className={getButtonClassName(action)}
            title={action.iconOnly ? action.label : undefined}
          >
            {icon}
            {!action.iconOnly && action.label}
          </Button>
        );
      })}
    </Stack>
  );
};

interface DropdownMenuAction {
  label: string;
  onClick: () => void;
  icon?: React.ReactNode;
  disabled?: boolean;
}

interface DropdownMenuProps {
  actions: DropdownMenuAction[];
  button?: React.ReactNode;
}

export const DropdownMenu: React.FC<DropdownMenuProps> = ({ actions, button }) => {
  const [open, setOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  return (
    <div className="relative inline-block" ref={menuRef}>
      <button
        type="button"
        className="p-2 rounded hover:bg-gray-100 focus:outline-none"
        onClick={() => setOpen((v) => !v)}
      >
{/* <IoChevronDownCircleOutline /> */}
{button || <span className="bg-blue-light text-blue p-2 rounded-md  whitespace-nowrap flex items-center">Select Actions 
<IoChevronDownCircleOutline className="ml-2" size={20} />

  </span>}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-44 bg-white border border-gray-200 rounded shadow-lg z-50">
          {actions.map((action, idx) => (
            <button
              key={idx}
              type="button"
              className={`w-full flex items-center gap-2 px-4 py-2 text-left  disabled:opacity-50 ${action.disabled ? 'cursor-not-allowed' : ''}`}
              onClick={() => { setOpen(false); if (!action.disabled) action.onClick(); }}
              disabled={action.disabled}
            >
              {action.icon}
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ActionButtons; 