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

  app.get("/api/products", async (req, res) => {
    try {
      const products = await storage.getProducts();
      res.json(products);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch products" });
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
      const materials = await storage.getMaterialsByRoom(req.params.roomId);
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
