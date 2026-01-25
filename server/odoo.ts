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

  async search(
    model: string,
    domain: any[][],
    options?: { offset?: number; limit?: number }
  ): Promise<number[]> {
    await this.ensureConnected();
    const params: any[] = [domain];
    if (options?.offset !== undefined || options?.limit !== undefined) {
      params.push(options?.offset ?? 0);
      params.push(options?.limit ?? 100);
    }
    return await this.client.execute_kw(model, "search", params);
  }

  async searchRead(
    model: string,
    domain: any[][],
    fields: string[],
    options?: { offset?: number; limit?: number; order?: string }
  ): Promise<any[]> {
    await this.ensureConnected();
    const kwargs: any = { fields };
    if (options?.offset !== undefined) kwargs.offset = options.offset;
    if (options?.limit !== undefined) kwargs.limit = options.limit;
    if (options?.order) kwargs.order = options.order;
    return await this.client.execute_kw(model, "search_read", [[domain], kwargs]);
  }

  async read(model: string, ids: number[], fields: string[]): Promise<any[]> {
    await this.ensureConnected();
    return await this.client.execute_kw(model, "read", [ids, fields]);
  }

  async create(model: string, values: Record<string, any>): Promise<number> {
    await this.ensureConnected();
    return await this.client.execute_kw(model, "create", [[values]]);
  }

  async write(
    model: string,
    ids: number[],
    values: Record<string, any>
  ): Promise<boolean> {
    await this.ensureConnected();
    return await this.client.execute_kw(model, "write", [ids, values]);
  }

  async unlink(model: string, ids: number[]): Promise<boolean> {
    await this.ensureConnected();
    return await this.client.execute_kw(model, "unlink", [ids]);
  }

  async searchCount(model: string, domain: any[][]): Promise<number> {
    await this.ensureConnected();
    return await this.client.execute_kw(model, "search_count", [domain]);
  }

  async fieldsGet(
    model: string,
    attributes?: string[]
  ): Promise<Record<string, any>> {
    await this.ensureConnected();
    const kwargs = attributes ? { attributes } : {};
    return await this.client.execute_kw(model, "fields_get", [[], kwargs]);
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
