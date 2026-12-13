'use client';

import React from 'react';
import Flex from './Flex';

interface CardProps {
  title: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  noPadding?: boolean;
}


const Card: React.FC<CardProps> = ({ title, children, className = '', noPadding = false }) => (
  <Flex direction="col" className={`w-full rounded-xl border border-gray-100 bg-white text-gray-900 shadow ${className}`}>
    <Flex direction="col" className={noPadding ? 'w-full' : 'w-full space-y-1.5 p-6'}>
      <h3 className="font-medium text-accent leading-none text-xl">{title}</h3>
    </Flex>
    <Flex direction="col" className={noPadding ? 'w-full' : 'w-full p-6 pt-0'}>
      {children}
    </Flex>
  </Flex>
);

export default Card; 