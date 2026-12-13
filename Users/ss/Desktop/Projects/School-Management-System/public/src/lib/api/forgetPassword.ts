export const forgetPassword = async (email: string) => {
  if (!email) throw new Error("Email is required");

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
  if (!baseUrl) throw new Error("BASE_URL is not defined in .env.local");

  const apiUrl = `${baseUrl}/auth/forget-password/`;

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email }),
  });

  if (!response.ok) {
    const text = await response.text();
    console.error("Server response:", text);
    throw new Error(`Failed to send OTP. Status: ${response.status}`);
  }

  return await response.json();
};
