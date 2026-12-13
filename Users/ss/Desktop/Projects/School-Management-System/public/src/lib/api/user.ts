export async function createUser(userData: {
  name: string;
  login: string;
  password: string;
  email: string;
  user_type: string;
  tenant: number;
  role: string;
}) {
  const body = {
    jsonrpc: "2.0",
    method: "model.res.user.create",
    id: 2,
    params: [
      [userData],
      {}
    ]
  };

  const response = await fetch("/api/tryton", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error("Failed to create user");
  }

  return response.json();
}    