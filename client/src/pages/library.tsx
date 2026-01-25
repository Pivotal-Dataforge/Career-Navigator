import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Package, Search, Filter, Grid3X3, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { z } from "zod";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Product } from "@shared/schema";

// Extended product type with price from Odoo
interface ProductWithPrice extends Product {
  price?: number;
}
import { useState, useMemo } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const productSchema = z.object({
  name: z.string().min(1, "Product name is required"),
  collection: z.string().optional(),
  category: z.string().min(1, "Category is required"),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
  availableFinishes: z.array(z.string()).optional(),
  availableTreatments: z.array(z.string()).optional(),
  dimensions: z.string().optional(),
  mounting: z.string().optional(),
  maintenance: z.string().optional(),
});

type ProductForm = z.infer<typeof productSchema>;

const categoryLabels: Record<string, string> = {
  door_hardware: "Architectural Hardware",
  mirrors: "Mirrors",
  accessories: "Accessories",
  other: "Other",
};

const finishOptions = [
  { value: "bronze", label: "Bronze" },
  { value: "stainless_steel", label: "Stainless Steel" },
  { value: "black_steel", label: "Black Steel" },
  { value: "brass", label: "Brass" },
  { value: "chrome", label: "Chrome" },
  { value: "nickel", label: "Nickel" },
  { value: "copper", label: "Copper" },
];

const treatmentOptions = [
  { value: "matte", label: "Matte" },
  { value: "polished", label: "Polished" },
  { value: "brushed", label: "Brushed" },
  { value: "satin", label: "Satin" },
  { value: "antique", label: "Antique" },
];

function ProductCard({ product }: { product: ProductWithPrice }) {
  return (
    <Card
      className="group overflow-visible border border-card-border hover-elevate transition-all duration-200"
      data-testid={`card-product-${product.id}`}
    >
      <div className="aspect-square bg-muted flex items-center justify-center rounded-t-md">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover rounded-t-md"
          />
        ) : (
          <Package className="w-12 h-12 text-muted-foreground" />
        )}
      </div>
      <div className="p-4">
        <div className="mb-2">
          <h3 className="font-medium text-sm truncate" data-testid={`text-product-name-${product.id}`}>
            {product.name}
          </h3>
          {product.collection && (
            <p className="text-xs text-muted-foreground truncate">
              {product.collection}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="secondary" className="text-xs">
            {categoryLabels[product.category] || product.category}
          </Badge>
          {product.availableFinishes && product.availableFinishes.length > 0 && (
            <span className="text-xs text-muted-foreground">
              {product.availableFinishes.length} finishes
            </span>
          )}
        </div>
        {product.price && product.price > 1 && (
          <p className="text-sm font-medium mt-2">
            €{product.price.toLocaleString()}
          </p>
        )}
        {product.description && (
          <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
            {product.description}
          </p>
        )}
      </div>
    </Card>
  );
}

function ProductListItem({ product }: { product: ProductWithPrice }) {
  return (
    <div
      className="flex items-center gap-4 py-4 px-4 border-b border-border last:border-b-0 hover-elevate"
      data-testid={`list-item-product-${product.id}`}
    >
      <div className="w-16 h-16 rounded-md bg-muted flex items-center justify-center flex-shrink-0">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover rounded-md"
          />
        ) : (
          <Package className="w-6 h-6 text-muted-foreground" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="font-medium text-sm truncate">{product.name}</span>
          {product.collection && (
            <span className="text-sm text-muted-foreground">· {product.collection}</span>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="secondary" className="text-xs">
            {categoryLabels[product.category] || product.category}
          </Badge>
          {product.availableFinishes && product.availableFinishes.length > 0 && (
            <span className="text-xs text-muted-foreground">
              {product.availableFinishes.length} finishes
            </span>
          )}
          {product.availableTreatments && product.availableTreatments.length > 0 && (
            <span className="text-xs text-muted-foreground">
              {product.availableTreatments.length} treatments
            </span>
          )}
        </div>
      </div>
      {product.price && product.price > 1 && (
        <span className="text-sm font-medium hidden md:block">
          €{product.price.toLocaleString()}
        </span>
      )}
    </div>
  );
}

function ProductCardSkeleton() {
  return (
    <Card className="border border-card-border">
      <Skeleton className="aspect-square rounded-t-md" />
      <div className="p-4">
        <Skeleton className="h-5 w-32 mb-1" />
        <Skeleton className="h-4 w-24 mb-3" />
        <Skeleton className="h-5 w-20" />
      </div>
    </Card>
  );
}

function EmptyState({ onCreateClick }: { onCreateClick: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 px-4">
      <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-6">
        <Package className="w-10 h-10 text-muted-foreground" />
      </div>
      <h3 className="text-xl font-medium mb-2">No products yet</h3>
      <p className="text-muted-foreground text-center mb-6 max-w-sm">
        Add products to your material library to start building your selection palette.
      </p>
      <Button onClick={onCreateClick} data-testid="button-create-first-product">
        <Plus className="w-4 h-4 mr-2" />
        Add Product
      </Button>
    </div>
  );
}

export default function LibraryPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const { toast } = useToast();

  const { data: products, isLoading } = useQuery<ProductWithPrice[]>({
    queryKey: ["/api/products"],
  });

  const form = useForm<ProductForm>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      collection: "",
      category: "door_hardware",
      description: "",
      imageUrl: "",
      availableFinishes: [],
      availableTreatments: [],
      dimensions: "",
      mounting: "",
      maintenance: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: ProductForm) => {
      return apiRequest("POST", "/api/products", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setDialogOpen(false);
      form.reset();
      toast({
        title: "Product added",
        description: "The product has been added to your library.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add product. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ProductForm) => {
    createMutation.mutate(data);
  };

  const filteredProducts = useMemo(() => {
    if (!products) return [];
    return products.filter((product) => {
      const matchesSearch =
        searchQuery === "" ||
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (product.collection &&
          product.collection.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory =
        categoryFilter === "all" || product.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, categoryFilter]);

  return (
    <div className="min-h-full">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight mb-1">Material Library</h1>
            <p className="text-muted-foreground">
              Browse and manage your product collection
            </p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-product">
                <Plus className="w-4 h-4 mr-2" />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add Product</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Product Name</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., Arc Door Handle"
                            {...field}
                            data-testid="input-product-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="collection"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Collection</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="e.g., Minimal Series"
                              {...field}
                              data-testid="input-collection"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger data-testid="select-category">
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="door_hardware">Architectural Hardware</SelectItem>
                              <SelectItem value="mirrors">Mirrors</SelectItem>
                              <SelectItem value="accessories">Accessories</SelectItem>
                              <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Product description"
                            className="resize-none"
                            {...field}
                            data-testid="textarea-description"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="availableFinishes"
                    render={() => (
                      <FormItem>
                        <FormLabel>Available Finishes</FormLabel>
                        <div className="grid grid-cols-2 gap-2">
                          {finishOptions.map((finish) => (
                            <FormField
                              key={finish.value}
                              control={form.control}
                              name="availableFinishes"
                              render={({ field }) => (
                                <FormItem className="flex items-center space-x-2 space-y-0">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value?.includes(finish.value)}
                                      onCheckedChange={(checked) => {
                                        const currentValue = field.value || [];
                                        if (checked) {
                                          field.onChange([...currentValue, finish.value]);
                                        } else {
                                          field.onChange(
                                            currentValue.filter((v) => v !== finish.value)
                                          );
                                        }
                                      }}
                                    />
                                  </FormControl>
                                  <FormLabel className="text-sm font-normal cursor-pointer">
                                    {finish.label}
                                  </FormLabel>
                                </FormItem>
                              )}
                            />
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="availableTreatments"
                    render={() => (
                      <FormItem>
                        <FormLabel>Surface Treatments</FormLabel>
                        <div className="grid grid-cols-2 gap-2">
                          {treatmentOptions.map((treatment) => (
                            <FormField
                              key={treatment.value}
                              control={form.control}
                              name="availableTreatments"
                              render={({ field }) => (
                                <FormItem className="flex items-center space-x-2 space-y-0">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value?.includes(treatment.value)}
                                      onCheckedChange={(checked) => {
                                        const currentValue = field.value || [];
                                        if (checked) {
                                          field.onChange([...currentValue, treatment.value]);
                                        } else {
                                          field.onChange(
                                            currentValue.filter((v) => v !== treatment.value)
                                          );
                                        }
                                      }}
                                    />
                                  </FormControl>
                                  <FormLabel className="text-sm font-normal cursor-pointer">
                                    {treatment.label}
                                  </FormLabel>
                                </FormItem>
                              )}
                            />
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="dimensions"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Dimensions</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., 140 × 52 × 18 mm"
                            {...field}
                            data-testid="input-dimensions"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex justify-end gap-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createMutation.isPending}
                      data-testid="button-submit-product"
                    >
                      {createMutation.isPending ? "Adding..." : "Add Product"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex items-center gap-4 mb-6 flex-wrap">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              data-testid="input-search-products"
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[200px]" data-testid="select-filter-category">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="door_hardware">Architectural Hardware</SelectItem>
              <SelectItem value="mirrors">Mirrors</SelectItem>
              <SelectItem value="accessories">Accessories</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center border rounded-md p-0.5">
            <Button
              variant={viewMode === "grid" ? "secondary" : "ghost"}
              size="sm"
              className="h-7 px-2"
              onClick={() => setViewMode("grid")}
              data-testid="button-library-view-grid"
            >
              <Grid3X3 className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "secondary" : "ghost"}
              size="sm"
              className="h-7 px-2"
              onClick={() => setViewMode("list")}
              data-testid="button-library-view-list"
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {isLoading ? (
          viewMode === "grid" ? (
            <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {[...Array(8)].map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : (
            <Card className="border border-card-border">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-4 border-b border-border last:border-b-0">
                  <Skeleton className="w-16 h-16 rounded-md" />
                  <div className="flex-1">
                    <Skeleton className="h-5 w-40 mb-2" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                </div>
              ))}
            </Card>
          )
        ) : filteredProducts.length > 0 ? (
          viewMode === "grid" ? (
            <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <Card className="border border-card-border">
              {filteredProducts.map((product) => (
                <ProductListItem key={product.id} product={product} />
              ))}
            </Card>
          )
        ) : products && products.length > 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <p className="text-muted-foreground mb-4">No products match your search</p>
            <Button
              variant="outline"
              onClick={() => {
                setSearchQuery("");
                setCategoryFilter("all");
              }}
            >
              Clear Filters
            </Button>
          </div>
        ) : (
          <EmptyState onCreateClick={() => setDialogOpen(true)} />
        )}
      </div>
    </div>
  );
}
