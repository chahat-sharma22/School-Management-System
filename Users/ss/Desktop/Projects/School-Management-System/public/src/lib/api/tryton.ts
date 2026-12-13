// Tryton API Configuration and Service Layer

export interface TrytonConfig {
  baseUrl: string;
  database: string;
  username: string;
  password: string;
}

export interface User {
  id?: number;
  name: string;
  email: string;
  login: string;
  active: boolean;
  groups?: number[];
  company?: number;
  language?: string;
  timezone?: string;
  created_at?: string;
  updated_at?: string;
}

export interface TrytonResponse<T> {
  result: T;
  error?: string;
}

export interface Group {
  id: number;
  name: string;
}

export interface Company {
  id: number;
  name: string;
}

class TrytonAPI {
  private config: TrytonConfig;
  private sessionId: string | null = null;

  constructor(config: TrytonConfig) {
    this.config = config;
  }

  private async authenticate(): Promise<string> {
    if (this.sessionId) return this.sessionId;

    const response = await fetch(`${this.config.baseUrl}/common/common/authentication`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        params: {
          database: this.config.database,
          username: this.config.username,
          password: this.config.password,
        },
      }),
    });

    const data = await response.json();
    if (data.error) {
      throw new Error(`Authentication failed: ${data.error}`);
    }

    this.sessionId = data.result as string;
    return this.sessionId;
  }

  private async makeRequest<T>(
    model: string,
    method: string,
    params: Record<string, unknown> = {}
  ): Promise<TrytonResponse<T>> {
    const sessionId = await this.authenticate();

    const response = await fetch(`${this.config.baseUrl}/model/${model}/${method}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sessionId}`,
      },
      body: JSON.stringify({
        params: {
          session_id: sessionId,
          ...params,
        },
      }),
    });

    const data = await response.json();
    return data;
  }

  // User CRUD Operations
  async getUsers(domain: unknown[] = [], fields: string[] = []): Promise<User[]> {
    const response = await this.makeRequest('res.user', 'search_read', {
      domain,
      fields: fields.length > 0 ? fields : ['id', 'name', 'email', 'login', 'active', 'groups', 'company', 'language', 'timezone', 'created_at', 'updated_at'],
    });

    if (response.error) {
      throw new Error(`Failed to fetch users: ${response.error}`);
    }

    return (response.result as User[]) || [];
  }

  async getUser(id: number): Promise<User> {
    const response = await this.makeRequest('res.user', 'read', {
      ids: [id],
      fields: ['id', 'name', 'email', 'login', 'active', 'groups', 'company', 'language', 'timezone', 'created_at', 'updated_at'],
    });

    if (response.error) {
      throw new Error(`Failed to fetch user: ${response.error}`);
    }

    return (response.result as User[])[0];
  }

  async createUser(userData: Omit<User, 'id'>): Promise<number> {
    const response = await this.makeRequest('res.user', 'create', {
      vals: [userData],
    });

    if (response.error) {
      throw new Error(`Failed to create user: ${response.error}`);
    }

    return response.result as number;
  }

  async updateUser(id: number, userData: Partial<User>): Promise<boolean> {
    const response = await this.makeRequest('res.user', 'write', {
      ids: [id],
      vals: userData,
    });

    if (response.error) {
      throw new Error(`Failed to update user: ${response.error}`);
    }

    return response.result as boolean;
  }

  async deleteUser(id: number): Promise<boolean> {
    const response = await this.makeRequest('res.user', 'delete', {
      ids: [id],
    });

    if (response.error) {
      throw new Error(`Failed to delete user: ${response.error}`);
    }

    return response.result as boolean;
  }

  // Additional helper methods
  async getGroups(): Promise<Group[]> {
    const response = await this.makeRequest<Group[]>(
      'res.group',
      'search_read',
      {
        domain: [],
        fields: ['id', 'name'],
      }
    );

    if (response.error) {
      throw new Error(`Failed to fetch groups: ${response.error}`);
    }

    return response.result || [];
  }

  async getCompanies(): Promise<Company[]> {
    const response = await this.makeRequest<Company[]>(
      'company.company',
      'search_read',
      {
        domain: [],
        fields: ['id', 'name'],
      }
    );

    if (response.error) {
      throw new Error(`Failed to fetch companies: ${response.error}`);
    }

    return response.result || [];
  }

  // Public generic method for model/method calls
  async callMethod<T = any>(model: string, method: string, params: Record<string, unknown> = {}): Promise<TrytonResponse<T>> {
    return this.makeRequest<T>(model, method, params);
  }
}

// Create and export a default instance
// You should configure this with your actual Tryton server details
const trytonAPI = new TrytonAPI({
  baseUrl: process.env.NEXT_PUBLIC_TRYTON_BASE_URL || 'http://localhost:8000',
  database: process.env.NEXT_PUBLIC_TRYTON_DATABASE || 'school_management',
  username: process.env.NEXT_PUBLIC_TRYTON_USERNAME || 'admin',
  password: process.env.NEXT_PUBLIC_TRYTON_PASSWORD || 'admin',
});

export default trytonAPI;
export { TrytonAPI }; 