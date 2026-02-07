import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { odooClient } from "./odoo";
import {
  insertProjectSchema,
  insertRoomSchema,
  insertProductSchema,
  insertRoomMaterialSchema,
} from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // ============ Odoo Connection ============

  app.get("/api/odoo/status", async (req, res) => {
    try {
      const config = odooClient.getConfig();
      res.json({
        configured: !!(config.url && config.db && config.username && config.hasApiKey),
        connected: odooClient.isConnected(),
        config: {
          url: config.url,
          database: config.db,
          username: config.username,
        },
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to get Odoo status" });
    }
  });

  app.post("/api/odoo/connect", async (req, res) => {
    try {
      const success = await odooClient.connect();
      if (success) {
        res.json({ success: true, message: "Connected to Odoo successfully" });
      } else {
        res.status(500).json({ success: false, message: "Failed to connect to Odoo" });
      }
    } catch (error: any) {
      res.status(500).json({ success: false, message: error.message || "Connection failed" });
    }
  });

  app.get("/api/odoo/test", async (req, res) => {
    try {
      const success = await odooClient.connect();
      if (!success) {
        return res.status(500).json({ error: "Failed to connect to Odoo" });
      }

      const partnerIds = await odooClient.search(
        "res.partner",
        [["id", ">", 0]],
        { limit: 5 }
      );

      let partners: any[] = [];
      if (partnerIds.length > 0) {
        partners = await odooClient.read(
          "res.partner",
          partnerIds,
          ["name", "email"]
        );
      }

      res.json({
        success: true,
        message: "Odoo connection test successful",
        partnerIds,
        sampleData: partners,
      });
    } catch (error: any) {
      res.status(500).json({
        error: "Odoo test failed",
        details: error.message,
      });
    }
  });

  app.get("/api/odoo/product-categories", async (req, res) => {
    try {
      await odooClient.connect();
      const categories = await odooClient.searchRead(
        "product.category",
        [["id", ">", 0]],
        ["id", "name", "complete_name", "parent_id"],
        { limit: 100 }
      );
      res.json({ success: true, categories });
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch categories", details: error.message });
    }
  });

  app.get("/api/odoo/product-fields", async (req, res) => {
    try {
      await odooClient.connect();
      const fields = await odooClient.fieldsGet("product.product", ["string", "type"]);
      res.json({ success: true, fields });
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch product fields", details: error.message });
    }
  });

  app.get("/api/odoo/products", async (req, res) => {
    try {
      await odooClient.connect();
      const categoryNames = (req.query.categories as string)?.split(",") || [];
      
      let categoryIds: number[] = [];
      if (categoryNames.length > 0) {
        const allCategories = await odooClient.searchRead(
          "product.category",
          [["id", ">", 0]],
          ["id", "name", "complete_name"],
          { limit: 500 }
        );
        
        categoryIds = allCategories
          .filter((cat: any) => 
            categoryNames.some(name => 
              cat.name?.toLowerCase().includes(name.toLowerCase()) ||
              cat.complete_name?.toLowerCase().includes(name.toLowerCase())
            )
          )
          .map((cat: any) => cat.id);
      }

      const domain: any[] = categoryIds.length > 0 
        ? [["categ_id", "in", categoryIds]]
        : [["id", ">", 0]];

      const products = await odooClient.searchRead(
        "product.product",
        domain,
        ["id", "name", "default_code", "categ_id", "list_price", "description_sale"],
        { limit: 200 }
      );

      res.json({ 
        success: true, 
        count: products.length,
        categoryIds,
        products 
      });
    } catch (error: any) {
      res.status(500).json({ error: "Failed to fetch products", details: error.message });
    }
  });
  
  // ============ Projects ============
  
  app.get("/api/projects", async (req, res) => {
    try {
      const projects = await storage.getProjects();
      res.json(projects);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch projects" });
    }
  });

  app.get("/api/projects/:id", async (req, res) => {
    try {
      const project = await storage.getProject(req.params.id);
      if (!project) {
        return res.status(404).json({ error: "Project not found" });
      }
      res.json(project);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch project" });
    }
  });

  app.post("/api/projects", async (req, res) => {
    try {
      const parsed = insertProjectSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues });
      }
      const project = await storage.createProject(parsed.data);
      res.status(201).json(project);
    } catch (error) {
      res.status(500).json({ error: "Failed to create project" });
    }
  });

  app.patch("/api/projects/:id", async (req, res) => {
    try {
      const project = await storage.updateProject(req.params.id, req.body);
      if (!project) {
        return res.status(404).json({ error: "Project not found" });
      }
      res.json(project);
    } catch (error) {
      res.status(500).json({ error: "Failed to update project" });
    }
  });

  app.delete("/api/projects/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteProject(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Project not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete project" });
    }
  });

  // ============ Rooms ============

  app.get("/api/projects/:projectId/rooms", async (req, res) => {
    try {
      const rooms = await storage.getRoomsByProject(req.params.projectId);
      res.json(rooms);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch rooms" });
    }
  });

  app.get("/api/rooms/:id", async (req, res) => {
    try {
      const room = await storage.getRoom(req.params.id);
      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }
      res.json(room);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch room" });
    }
  });

  app.post("/api/projects/:projectId/rooms", async (req, res) => {
    try {
      const roomData = { ...req.body, projectId: req.params.projectId };
      const parsed = insertRoomSchema.safeParse(roomData);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues });
      }
      const room = await storage.createRoom(parsed.data);
      res.status(201).json(room);
    } catch (error) {
      res.status(500).json({ error: "Failed to create room" });
    }
  });

  app.patch("/api/rooms/:id", async (req, res) => {
    try {
      const room = await storage.updateRoom(req.params.id, req.body);
      if (!room) {
        return res.status(404).json({ error: "Room not found" });
      }
      res.json(room);
    } catch (error) {
      res.status(500).json({ error: "Failed to update room" });
    }
  });

  app.delete("/api/rooms/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteRoom(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Room not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete room" });
    }
  });

  // ============ Products ============

  // Helper function to map Odoo category to our MaterialCategory
  function mapOdooCategory(categId: any): string {
    if (!categId) return "other";
    const categoryName = Array.isArray(categId) ? categId[1] : String(categId);
    const lowerName = categoryName.toLowerCase();
    if (lowerName.includes("mirror")) return "mirrors";
    if (lowerName.includes("accessor")) return "accessories";
    if (lowerName.includes("hardware") || lowerName.includes("architectural")) return "door_hardware";
    return "other";
  }

  // Helper function to extract finish from product code
  function extractFinishFromCode(code: string): string[] {
    if (!code) return [];
    const finishMap: Record<string, string> = {
      "AB": "bronze",
      "ABV": "bronze",
      "ABW": "bronze",
      "DB": "brass",
      "DBV": "brass",
      "BS": "stainless_steel",
      "WS": "stainless_steel",
      "NB": "nickel",
      "NP": "nickel",
      "BB": "black_steel",
    };
    
    const parts = code.split(" ");
    const lastPart = parts[parts.length - 1];
    
    if (finishMap[lastPart]) {
      return [finishMap[lastPart]];
    }
    return [];
  }

  // Helper to extract base product name (without finish variant)
  function extractBaseName(name: string): string {
    return name.replace(/\s+(Brass|Steel|Nickel|Bronze|Chrome|Copper)$/i, "").trim();
  }

  app.get("/api/products", async (req, res) => {
    try {
      // Try to fetch from Odoo first
      const connected = await odooClient.connect();
      
      if (connected) {
        // Fetch products from Mirrors, Accessories, and Architectural Hardware categories
        const targetCategories = [4, 5, 6]; // Mirrors, Accessories, Architectural Hardware
        
        const odooProducts = await odooClient.searchRead(
          "product.product",
          [["categ_id", "in", targetCategories]],
          ["id", "name", "default_code", "categ_id", "list_price", "description_sale"],
          { limit: 500 }
        );

        // Group products by base name to collect all finishes
        const productGroups = new Map<string, any>();
        
        for (const p of odooProducts) {
          const baseName = extractBaseName(p.name);
          const category = mapOdooCategory(p.categ_id);
          const key = `${baseName}-${category}`;
          
          if (!productGroups.has(key)) {
            productGroups.set(key, {
              id: String(p.id),
              name: baseName,
              collection: p.default_code ? p.default_code.split(" ")[0] : null,
              category: category,
              description: p.description_sale || null,
              imageUrl: null,
              availableFinishes: [],
              availableTreatments: [],
              dimensions: null,
              mounting: null,
              maintenance: null,
              price: p.list_price,
            });
          }
          
          // Add finishes from this variant
          const finishes = extractFinishFromCode(p.default_code);
          const group = productGroups.get(key)!;
          for (const finish of finishes) {
            if (!group.availableFinishes.includes(finish)) {
              group.availableFinishes.push(finish);
            }
          }
        }

        const products = Array.from(productGroups.values());
        
        // Cache Odoo products in local storage so they can be looked up by ID
        for (const product of products) {
          const existing = await storage.getProduct(product.id);
          if (!existing) {
            await storage.setProduct(product.id, product);
          }
        }
        
        return res.json(products);
      }
      
      // Fallback to local storage if Odoo is not connected
      const products = await storage.getProducts();
      res.json(products);
    } catch (error: any) {
      console.error("Failed to fetch products:", error.message);
      // Fallback to local storage on error
      try {
        const products = await storage.getProducts();
        res.json(products);
      } catch {
        res.status(500).json({ error: "Failed to fetch products" });
      }
    }
  });

  app.get("/api/products/:id", async (req, res) => {
    try {
      const product = await storage.getProduct(req.params.id);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch product" });
    }
  });

  app.post("/api/products", async (req, res) => {
    try {
      const parsed = insertProductSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues });
      }
      const product = await storage.createProduct(parsed.data);
      res.status(201).json(product);
    } catch (error) {
      res.status(500).json({ error: "Failed to create product" });
    }
  });

  app.patch("/api/products/:id", async (req, res) => {
    try {
      const product = await storage.updateProduct(req.params.id, req.body);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ error: "Failed to update product" });
    }
  });

  app.delete("/api/products/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteProduct(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete product" });
    }
  });

  // ============ Room Materials ============

  app.get("/api/rooms/:roomId/materials", async (req, res) => {
    try {
      let materials = await storage.getMaterialsByRoom(req.params.roomId);
      
      // If some materials are missing their product (Odoo products not yet cached),
      // try fetching them from Odoo
      const rawMaterials = await storage.getRawMaterialsByRoom(req.params.roomId);
      if (rawMaterials.length > 0 && materials.length < rawMaterials.length) {
        // Some products are missing - try to fetch from Odoo
        try {
          const connected = await odooClient.connect();
          if (connected) {
            const missingIds = rawMaterials
              .filter(m => !materials.find(mat => mat.id === m.id))
              .map(m => parseInt(m.productId))
              .filter(id => !isNaN(id));
            
            if (missingIds.length > 0) {
              const odooProducts = await odooClient.searchRead(
                "product.product",
                [["id", "in", missingIds]],
                ["id", "name", "default_code", "categ_id", "list_price", "description_sale"],
                { limit: 100 }
              );
              
              for (const p of odooProducts) {
                const product = {
                  id: String(p.id),
                  name: extractBaseName(p.name),
                  collection: p.default_code ? p.default_code.split(" ")[0] : null,
                  category: mapOdooCategory(p.categ_id),
                  description: p.description_sale || null,
                  imageUrl: null,
                  availableFinishes: extractFinishFromCode(p.default_code),
                  availableTreatments: [],
                  dimensions: null,
                  mounting: null,
                  maintenance: null,
                  price: p.list_price,
                };
                await storage.setProduct(String(p.id), product as any);
              }
              
              // Re-fetch materials now that products are cached
              materials = await storage.getMaterialsByRoom(req.params.roomId);
            }
          }
        } catch {
          // Ignore Odoo errors, return what we have
        }
      }
      
      res.json(materials);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch materials" });
    }
  });

  app.post("/api/rooms/:roomId/materials", async (req, res) => {
    try {
      const materialData = { ...req.body, roomId: req.params.roomId };
      const parsed = insertRoomMaterialSchema.safeParse(materialData);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues });
      }
      const material = await storage.createRoomMaterial(parsed.data);
      res.status(201).json(material);
    } catch (error) {
      res.status(500).json({ error: "Failed to create room material" });
    }
  });

  app.patch("/api/room-materials/:id", async (req, res) => {
    try {
      const material = await storage.updateRoomMaterial(req.params.id, req.body);
      if (!material) {
        return res.status(404).json({ error: "Room material not found" });
      }
      res.json(material);
    } catch (error) {
      res.status(500).json({ error: "Failed to update room material" });
    }
  });

  app.delete("/api/room-materials/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteRoomMaterial(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Room material not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete room material" });
    }
  });

  return httpServer;
}
