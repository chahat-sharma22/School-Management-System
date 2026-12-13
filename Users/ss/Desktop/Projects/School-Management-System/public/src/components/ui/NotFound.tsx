"use client";

import Image from "next/image";
import React from "react";

type ErrorImageProps = {
  title?: string;
  description?: string;
};

export default function ErrorImage({
  title = "404 - Page Not Found",
  description = "Sorry, the page you are looking for doesn't exist.",
}: ErrorImageProps) {
  return (
    <div className="relative w-full max-w-4xl mx-auto">
      <Image
        src="https://media.istockphoto.com/id/1467293440/vector/404-error-page-not-found-banner-cable-and-socket-cord-plug-system-error-broken-page.jpg?s=612x612&w=0&k=20&c=Ww8ogUdxi-og_yFZg_umRN5aU3ZlWSsSPjMe77pkST8="
        alt="404 Error"
        width={1000}
        height={1000}
        className="w-full h-auto object-cover rounded"
      />
      <div className="absolute inset-0 bg-black bg-opacity-40 flex flex-col justify-center items-center text-center text-white p-4">
        <h1 className="text-3xl font-bold mb-2">{title}</h1>
        <p className="text-lg">{description}</p>
      </div>
    </div>
  );
}
