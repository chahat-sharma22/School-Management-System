import React from 'react';

interface RadioButtonProps extends React.InputHTMLAttributes<HTMLInputElement> {
  checked: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  name: string;
  value: string;
}

const RadioButton: React.FC<RadioButtonProps> = ({ checked, onChange, name, value, ...props }) => (
  <input
    type="radio"
    checked={checked}
    onChange={onChange}
    name={name}
    value={value}
    {...props}
    className={"accent-[#4E99AD]" + (props.className || "")}
  />
);

export default RadioButton;
