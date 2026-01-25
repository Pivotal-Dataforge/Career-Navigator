import Odoo from "async-odoo-xmlrpc";

const odooConfig = {
  url: process.env.ODOO_URL || "",
  db: process.env.ODOO_DATABASE || "",
  username: process.env.ODOO_USERNAME || "",
  password: process.env.ODOO_API_KEY || "",
};

class OdooClient {
  private client: Odoo;
  private connected: boolean = false;

  constructor() {
    this.client = new Odoo(odooConfig);
  }

  async connect(): Promise<boolean> {
    if (this.connected) return true;

    try {
      await this.client.connect();
      this.connected = true;
      console.log("Connected to Odoo server");
      return true;
    } catch (error) {
      console.error("Failed to connect to Odoo:", error);
      this.connected = false;
      return false;
    }
  }

  async ensureConnected(): Promise<void> {
    if (!this.connected) {
      const success = await this.connect();
      if (!success) {
        throw new Error("Unable to connect to Odoo server");
      }
    }
  }

  // Library format: execute_kw(model, method, [domain, offset, limit])
  async search(
    model: string,
    domain: any[],
    options?: { offset?: number; limit?: number }
  ): Promise<number[]> {
    await this.ensureConnected();
    const params: any[] = [domain];
    if (options?.offset !== undefined) params.push(options.offset);
    if (options?.limit !== undefined) {
      if (params.length === 1) params.push(0); // offset defaults to 0
      params.push(options.limit);
    }
    return await this.client.execute_kw(model, "search", params);
  }

  // Library format: execute_kw(model, method, [domain, fields, offset, limit])
  async searchRead(
    model: string,
    domain: any[],
    fields: string[],
    options?: { offset?: number; limit?: number }
  ): Promise<any[]> {
    await this.ensureConnected();
    const params: any[] = [domain, fields];
    if (options?.offset !== undefined) params.push(options.offset);
    if (options?.limit !== undefined) {
      if (params.length === 2) params.push(0); // offset defaults to 0
      params.push(options.limit);
    }
    return await this.client.execute_kw(model, "search_read", params);
  }

  // Library format: execute_kw(model, 'read', [ids]) or [id, ['field1', 'field2']]
  async read(model: string, ids: number[], fields?: string[]): Promise<any[]> {
    await this.ensureConnected();
    if (fields && fields.length > 0) {
      return await this.client.execute_kw(model, "read", [ids, fields]);
    }
    return await this.client.execute_kw(model, "read", [ids]);
  }

  // Library format: execute_kw(model, 'create', [values])
  async create(model: string, values: Record<string, any>): Promise<number> {
    await this.ensureConnected();
    return await this.client.execute_kw(model, "create", [values]);
  }

  // Library format: execute_kw(model, 'write', [ids, values])
  async write(
    model: string,
    ids: number[],
    values: Record<string, any>
  ): Promise<boolean> {
    await this.ensureConnected();
    return await this.client.execute_kw(model, "write", [ids, values]);
  }

  // Library format: execute_kw(model, 'unlink', [ids])
  async unlink(model: string, ids: number[]): Promise<boolean> {
    await this.ensureConnected();
    return await this.client.execute_kw(model, "unlink", [ids]);
  }

  // Library format: execute_kw(model, 'search_count', [domain])
  async searchCount(model: string, domain: any[]): Promise<number> {
    await this.ensureConnected();
    return await this.client.execute_kw(model, "search_count", [domain]);
  }

  // Library format: execute_kw(model, 'fields_get', [[], [], [], ['string', 'type']])
  async fieldsGet(
    model: string,
    attributes?: string[]
  ): Promise<Record<string, any>> {
    await this.ensureConnected();
    const params = attributes ? [[], [], [], attributes] : [[]];
    return await this.client.execute_kw(model, "fields_get", params);
  }

  isConnected(): boolean {
    return this.connected;
  }

  getConfig() {
    return {
      url: odooConfig.url,
      db: odooConfig.db,
      username: odooConfig.username,
      hasApiKey: !!odooConfig.password,
    };
  }
}

export const odooClient = new OdooClient();
