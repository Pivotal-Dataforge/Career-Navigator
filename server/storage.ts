import {
  type User,
  type InsertUser,
  type Project,
  type InsertProject,
  type Room,
  type InsertRoom,
  type Product,
  type InsertProduct,
  type RoomMaterial,
  type InsertRoomMaterial,
  type RoomMaterialWithProduct,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  getProjects(): Promise<Project[]>;
  getProject(id: string): Promise<Project | undefined>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: string, project: Partial<InsertProject>): Promise<Project | undefined>;
  deleteProject(id: string): Promise<boolean>;

  getRoomsByProject(projectId: string): Promise<Room[]>;
  getRoom(id: string): Promise<Room | undefined>;
  createRoom(room: InsertRoom): Promise<Room>;
  updateRoom(id: string, room: Partial<InsertRoom>): Promise<Room | undefined>;
  deleteRoom(id: string): Promise<boolean>;

  getProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  setProduct(id: string, product: Product): Promise<void>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, product: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<boolean>;

  getMaterialsByRoom(roomId: string): Promise<RoomMaterialWithProduct[]>;
  getRawMaterialsByRoom(roomId: string): Promise<RoomMaterial[]>;
  getRoomMaterial(id: string): Promise<RoomMaterial | undefined>;
  createRoomMaterial(material: InsertRoomMaterial): Promise<RoomMaterial>;
  updateRoomMaterial(id: string, material: Partial<InsertRoomMaterial>): Promise<RoomMaterial | undefined>;
  deleteRoomMaterial(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private projects: Map<string, Project>;
  private rooms: Map<string, Room>;
  private products: Map<string, Product>;
  private roomMaterials: Map<string, RoomMaterial>;

  constructor() {
    this.users = new Map();
    this.projects = new Map();
    this.rooms = new Map();
    this.products = new Map();
    this.roomMaterials = new Map();

    this.seedProducts();
  }

  private seedProducts() {
    const sampleProducts: InsertProduct[] = [
      {
        name: "Arc Door Handle",
        collection: "Minimal Series",
        category: "door_hardware",
        description: "Elegant curved door handle with clean lines and premium finish. Perfect for contemporary interiors.",
        availableFinishes: ["bronze", "stainless_steel", "black_steel", "brass"],
        availableTreatments: ["matte", "polished", "brushed"],
        dimensions: "140 × 52 × 18 mm",
        mounting: "Rose mount, concealed screws",
        maintenance: "Clean with soft cloth, avoid abrasives",
      },
      {
        name: "Linear Pull Handle",
        collection: "Minimal Series",
        category: "door_hardware",
        description: "Streamlined pull handle for sliding doors and cabinets. Understated elegance for modern spaces.",
        availableFinishes: ["stainless_steel", "black_steel", "nickel"],
        availableTreatments: ["brushed", "satin"],
        dimensions: "250 × 20 × 30 mm",
        mounting: "Surface mount",
        maintenance: "Wipe with damp cloth",
      },
      {
        name: "Concealed Hinge System",
        collection: "Invisible Hardware",
        category: "door_hardware",
        description: "3D adjustable concealed hinges for flush doors. Completely invisible when door is closed.",
        availableFinishes: ["stainless_steel", "nickel"],
        availableTreatments: ["matte"],
        dimensions: "120 × 22 × 20 mm",
        mounting: "Mortise mount",
        maintenance: "Lubricate annually",
      },
      {
        name: "Floating Shelf Mirror",
        collection: "Reflection",
        category: "mirrors",
        description: "Frameless mirror with integrated LED lighting and anti-fog coating. Creates a floating effect on the wall.",
        availableFinishes: ["chrome", "brass"],
        availableTreatments: ["polished"],
        dimensions: "800 × 600 × 45 mm",
        mounting: "Wall mount with concealed fixings",
        maintenance: "Clean with glass cleaner",
      },
      {
        name: "Circular Vanity Mirror",
        collection: "Reflection",
        category: "mirrors",
        description: "Round mirror with slim metal frame. Timeless design for bathrooms and dressing areas.",
        availableFinishes: ["bronze", "brass", "black_steel"],
        availableTreatments: ["matte", "brushed"],
        dimensions: "Ø 700 × 30 mm",
        mounting: "Wall mount",
        maintenance: "Clean with soft cloth",
      },
      {
        name: "Towel Ring",
        collection: "Bath Essentials",
        category: "accessories",
        description: "Minimalist towel ring with wall-mounted design. Solid construction with premium finish.",
        availableFinishes: ["chrome", "stainless_steel", "black_steel", "brass"],
        availableTreatments: ["polished", "matte"],
        dimensions: "Ø 180 × 80 mm",
        mounting: "Wall mount with concealed screws",
        maintenance: "Wipe dry after use",
      },
      {
        name: "Robe Hook",
        collection: "Bath Essentials",
        category: "accessories",
        description: "Single robe hook with modern geometric design. Heavy-duty construction.",
        availableFinishes: ["bronze", "chrome", "black_steel"],
        availableTreatments: ["matte", "brushed"],
        dimensions: "50 × 50 × 60 mm",
        mounting: "Wall mount",
        maintenance: "Clean with damp cloth",
      },
      {
        name: "Flush Pull",
        collection: "Invisible Hardware",
        category: "door_hardware",
        description: "Recessed pull handle for pocket and sliding doors. Clean, minimal appearance.",
        availableFinishes: ["stainless_steel", "black_steel", "brass"],
        availableTreatments: ["brushed", "satin"],
        dimensions: "120 × 40 × 12 mm",
        mounting: "Mortise mount",
        maintenance: "Wipe clean",
      },
    ];

    sampleProducts.forEach((product) => {
      const id = randomUUID();
      const fullProduct: Product = {
        id,
        name: product.name,
        collection: product.collection ?? null,
        category: product.category,
        description: product.description ?? null,
        imageUrl: product.imageUrl ?? null,
        availableFinishes: product.availableFinishes ?? null,
        availableTreatments: product.availableTreatments ?? null,
        dimensions: product.dimensions ?? null,
        mounting: product.mounting ?? null,
        maintenance: product.maintenance ?? null,
      };
      this.products.set(id, fullProduct);
    });
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getProjects(): Promise<Project[]> {
    return Array.from(this.projects.values()).sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
    });
  }

  async getProject(id: string): Promise<Project | undefined> {
    return this.projects.get(id);
  }

  async createProject(insertProject: InsertProject): Promise<Project> {
    const id = randomUUID();
    const project: Project = {
      id,
      name: insertProject.name,
      client: insertProject.client ?? null,
      location: insertProject.location ?? null,
      status: insertProject.status ?? "concept",
      notes: insertProject.notes ?? null,
      createdAt: new Date(),
    };
    this.projects.set(id, project);
    return project;
  }

  async updateProject(id: string, updates: Partial<InsertProject>): Promise<Project | undefined> {
    const project = this.projects.get(id);
    if (!project) return undefined;
    const updated = { ...project, ...updates };
    this.projects.set(id, updated);
    return updated;
  }

  async deleteProject(id: string): Promise<boolean> {
    const rooms = await this.getRoomsByProject(id);
    for (const room of rooms) {
      await this.deleteRoom(room.id);
    }
    return this.projects.delete(id);
  }

  async getRoomsByProject(projectId: string): Promise<Room[]> {
    return Array.from(this.rooms.values()).filter(
      (room) => room.projectId === projectId
    );
  }

  async getRoom(id: string): Promise<Room | undefined> {
    return this.rooms.get(id);
  }

  async createRoom(insertRoom: InsertRoom): Promise<Room> {
    const id = randomUUID();
    const room: Room = {
      id,
      projectId: insertRoom.projectId,
      name: insertRoom.name,
      type: insertRoom.type ?? "other",
      description: insertRoom.description ?? null,
      notes: insertRoom.notes ?? null,
    };
    this.rooms.set(id, room);
    return room;
  }

  async updateRoom(id: string, updates: Partial<InsertRoom>): Promise<Room | undefined> {
    const room = this.rooms.get(id);
    if (!room) return undefined;
    const updated = { ...room, ...updates };
    this.rooms.set(id, updated);
    return updated;
  }

  async deleteRoom(id: string): Promise<boolean> {
    const materials = Array.from(this.roomMaterials.values()).filter(
      (m) => m.roomId === id
    );
    for (const material of materials) {
      this.roomMaterials.delete(material.id);
    }
    return this.rooms.delete(id);
  }

  async getProducts(): Promise<Product[]> {
    return Array.from(this.products.values());
  }

  async getProduct(id: string): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async setProduct(id: string, product: Product): Promise<void> {
    this.products.set(id, product);
  }

  async createProduct(insertProduct: InsertProduct): Promise<Product> {
    const id = randomUUID();
    const product: Product = {
      id,
      name: insertProduct.name,
      collection: insertProduct.collection ?? null,
      category: insertProduct.category,
      description: insertProduct.description ?? null,
      imageUrl: insertProduct.imageUrl ?? null,
      availableFinishes: insertProduct.availableFinishes ?? null,
      availableTreatments: insertProduct.availableTreatments ?? null,
      dimensions: insertProduct.dimensions ?? null,
      mounting: insertProduct.mounting ?? null,
      maintenance: insertProduct.maintenance ?? null,
    };
    this.products.set(id, product);
    return product;
  }

  async updateProduct(id: string, updates: Partial<InsertProduct>): Promise<Product | undefined> {
    const product = this.products.get(id);
    if (!product) return undefined;
    const updated = { ...product, ...updates };
    this.products.set(id, updated);
    return updated;
  }

  async deleteProduct(id: string): Promise<boolean> {
    return this.products.delete(id);
  }

  async getMaterialsByRoom(roomId: string): Promise<RoomMaterialWithProduct[]> {
    const materials = Array.from(this.roomMaterials.values()).filter(
      (m) => m.roomId === roomId
    );
    const result: RoomMaterialWithProduct[] = [];
    for (const material of materials) {
      const product = await this.getProduct(material.productId);
      if (product) {
        result.push({ ...material, product });
      }
    }
    return result;
  }

  async getRawMaterialsByRoom(roomId: string): Promise<RoomMaterial[]> {
    return Array.from(this.roomMaterials.values()).filter(
      (m) => m.roomId === roomId
    );
  }

  async getRoomMaterial(id: string): Promise<RoomMaterial | undefined> {
    return this.roomMaterials.get(id);
  }

  async createRoomMaterial(insertMaterial: InsertRoomMaterial): Promise<RoomMaterial> {
    const id = randomUUID();
    const material: RoomMaterial = {
      id,
      roomId: insertMaterial.roomId,
      productId: insertMaterial.productId,
      finish: insertMaterial.finish ?? null,
      treatment: insertMaterial.treatment ?? null,
      position: insertMaterial.position ?? null,
      quantity: insertMaterial.quantity ?? 1,
      notes: insertMaterial.notes ?? null,
    };
    this.roomMaterials.set(id, material);
    return material;
  }

  async updateRoomMaterial(
    id: string,
    updates: Partial<InsertRoomMaterial>
  ): Promise<RoomMaterial | undefined> {
    const material = this.roomMaterials.get(id);
    if (!material) return undefined;
    const updated = { ...material, ...updates };
    this.roomMaterials.set(id, updated);
    return updated;
  }

  async deleteRoomMaterial(id: string): Promise<boolean> {
    return this.roomMaterials.delete(id);
  }
}

export const storage = new MemStorage();
